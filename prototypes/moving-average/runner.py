"""Capture small, independent Python practice runs in a disposable worker."""

import ast
import builtins
import contextlib
import json
import math
import sys
from collections import deque
from itertools import count, islice
from types import ModuleType

_SOURCE = "<practice>"
_FRAME_LIMIT = 480
_TRACE_BYTES = 1_500_000
_EVENT_LIMIT = 3_000_000
_OUTPUT_LIMIT = 4096
_ITEMS = 24
_NAMES = 20


class ExecutionLimit(BaseException):
    """Stop an unusually long trace, even in code that catches Exception."""


class DebugStopped(BaseException):
    """The debugger requested termination before the current line ran."""


class _Output:
    def __init__(self):
        self.text = ""
        self.clipped = False

    def write(self, text):
        room = _OUTPUT_LIMIT - len(self.text)
        self.text += text[:room]
        self.clipped |= len(text) > room
        return len(text)

    def flush(self):
        pass


def _namespace():
    # Keep ordinary changes to __builtins__ or 'import builtins' local to this run.
    # This is state hygiene, not a sandbox. The host must enforce worker limits.
    private = ModuleType("builtins")
    private.__dict__.update(vars(builtins))
    standard_import = builtins.__import__

    def load(name, globals=None, locals=None, fromlist=(), level=0):
        if name == "builtins" and not level:
            return private
        return standard_import(name, globals, locals, fromlist, level)

    private.__import__ = load
    return {"__name__": "__practice__", "__builtins__": private.__dict__}


def _short(text, limit=100):
    return text if len(text) <= limit else text[:limit - 1] + "…"


def _text(value, depth=0):
    # Do not run learner-defined __repr__ methods during tracing.
    kind = type(value)
    if kind is int and value.bit_length() > 512:
        return f"<int, {value.bit_length()} bits>"
    if kind in (str, bytes):
        return repr(value[:72]) + ("…" if len(value) > 72 else "")
    if kind in (int, float, bool, complex, type(None), range):
        return repr(value)
    if kind in (list, tuple, dict, deque, set, frozenset):
        if depth:
            return f"<{kind.__name__}, {len(value)}>"
        left, right = {tuple: ("(", ")"), dict: ("{", "}"), set: ("{", "}"),
                       frozenset: ("frozenset({", "})"), deque: ("deque([", "])")}.get(kind, ("[", "]"))
        parts = _items(value, 8)
        if len(value) > len(parts):
            parts.append("…")
        if kind is set and not parts:
            return "set()"
        if kind is tuple and len(parts) == 1:
            parts.append("")
        return left + _short(", ".join(parts), 104) + right
    return "<" + _short(kind.__name__, 60) + ">"


def _items(value, limit):
    if type(value) is dict:
        return [_short(f"{_text(k, 1)}: {_text(v, 1)}", 64)
                for k, v in islice(value.items(), limit)]
    return [_short(_text(item, 1), 64) for item in islice(value, limit)]


class _Recorder:
    def __init__(self, enabled):
        self.enabled = enabled
        self.recording = False
        self.frames = []
        self.call = 0
        self.owner = None
        self.pending = {}
        self.objects = {}
        self.ids = count(1)
        self.debugger = None
        self.events = self.size = 0
        self.truncated = False
        self.location = None

    def describe(self, value):
        kind = type(value)
        result = {"type": _short(kind.__name__, 60), "text": _short(_text(value), 120)}
        if kind in (list, tuple, dict, deque, set, frozenset):
            # Retain identities until the trace is frozen so recycled addresses
            # never make a fresh container appear to alias a discarded one.
            key = id(value)
            if key not in self.objects:
                self.objects[key] = (value, next(self.ids))
            result.update(id=self.objects[key][1], items=_items(value, _ITEMS), length=len(value))
        return result

    def variables(self, mapping, local=False):
        names = {}
        for key, obj in mapping.items():
            if type(key) is not str or (local and (key == "self" or key.startswith("."))):
                continue
            if len(names) == _NAMES:
                self.truncated = True
                break
            names[_short(key, 90)] = self.describe(obj)
        return names

    def snapshot(self, frame, line, kind):
        try:
            fields = object.__getattribute__(self.owner, "__dict__")
        except (AttributeError, TypeError):
            fields = {}
        return {"line": max(1, line), "call": self.call, "kind": kind,
                "method": frame.f_code.co_name if frame else ("__init__" if not self.call else "next"),
                "fields": self.variables(fields),
                "locals": self.variables(frame.f_locals, True) if frame and self.recording else {}}

    def capture(self, frame, line, kind, ret=None):
        if not self.enabled:
            return
        if len(self.frames) >= _FRAME_LIMIT or self.size > _TRACE_BYTES:
            self.truncated = True
            return
        data = self.snapshot(frame, line, kind)
        if kind == "return":
            data["ret"] = _short(_text(ret), 120)
        self.size += len(json.dumps(data))
        if self.size <= _TRACE_BYTES:
            self.frames.append(data)
        else:
            self.truncated = True

    def visit(self, frame, event, arg):
        if frame.f_code.co_filename != _SOURCE:
            return None
        self.events += 1
        if self.events > _EVENT_LIMIT:
            self.truncated = True
            self.location = (frame, frame.f_lineno)
            raise ExecutionLimit("Execution exceeded the practice step limit.")
        if not self.recording or (not self.enabled and self.debugger is None):
            return self.visit

        # Python signals 'line' just BEFORE executing it. A pending line belongs
        # to its own frame, so helpers cannot prematurely complete a caller's line.
        if event == "call":
            if self.owner is None and frame.f_code.co_name == "__init__" and frame.f_code.co_argcount:
                self.owner = frame.f_locals.get(frame.f_code.co_varnames[0])
            self.capture(frame, frame.f_lineno, "enter")
        elif event == "line":
            if frame in self.pending:
                self.capture(frame, self.pending[frame], "line")
            self.pending[frame] = frame.f_lineno
            if self.debugger is not None:
                self.debugger.before_line(frame, self)
        elif event == "exception":
            # A propagating exception generates a synthetic return with None.
            # Only an exception escaping the learner's code is a failed run.
            self.pending.pop(frame, None)
        elif event == "return":
            if self.pending.pop(frame, None) is not None:
                self.capture(frame, frame.f_lineno, "return", arg)
        return self.visit


class _Debugger:
    """Pause synchronously inside the trace hook without re-running learner code."""

    def __init__(self, callback, output, results, start_call, source):
        self.callback = callback
        self.start_call = start_call
        self.references = {}
        # Link names in the highlighted line to snapshots. Never evaluate a
        # learner expression, call a property or repeat a function for a hint.
        try:
            tree = ast.parse(source, _SOURCE)
        except (SyntaxError, ValueError, RecursionError):
            tree = None  # compile() in run_practice will report the original error.
        for node in ast.walk(tree) if tree else ():
            if isinstance(node, ast.AugAssign):
                node = node.target
            elif not isinstance(getattr(node, "ctx", None), ast.Load):
                continue
            if isinstance(node, ast.Name) and node.id != "self":
                name = node.id
            elif (isinstance(node, ast.Attribute) and isinstance(node.value, ast.Name)
                  and node.value.id == "self"):
                name = "self." + node.attr
            else:
                continue
            self.references.setdefault(node.lineno, set()).add(name)
        self.output = output
        self.results = results
        self.mode = "into"
        self.lines = set()
        self.targets = set()
        # Inspecting a suspended caller must not change replay's object IDs,
        # consume its frame budget or modify its truncation status.
        self.view = _Recorder(False)
        self.view.recording = True

    def before_line(self, frame, recorder):
        # Recreate earlier state once in this same instance, without pausing.
        if recorder.call < self.start_call:
            return
        if frame.f_lineno not in self.lines and self.mode != "into":
            if self.mode == "continue":
                return
            if self.view.call == recorder.call and frame not in self.targets:
                return

        # Track frame identity, not function names, including recursive helpers.
        chain = []
        caller = frame
        while caller is not None:
            if caller.f_code.co_filename == _SOURCE:
                chain.append(caller)
            caller = caller.f_back
        view = self.view
        view.call = recorder.call
        view.owner = recorder.owner
        view.truncated = False
        paused = view.snapshot(frame, frame.f_lineno, "pause")
        paused["references"] = sorted(self.references.get(frame.f_lineno, ()))
        stack = [{"method": f.f_code.co_name, "line": f.f_lineno,
                  "locals": paused["locals"] if f is frame else view.variables(f.f_locals, True)}
                 for f in reversed(chain[:24])]
        paused.update(stack=stack, stdout=self.output.text, results=self.results,
                      stackOmitted=len(chain) - len(stack),
                      truncated=view.truncated or self.output.clipped)
        # Keep only visible live objects, even after the replay budget is spent.
        visible = {v["id"] for group in [paused["fields"], *(s["locals"] for s in stack)]
                   for v in group.values() if "id" in v}
        view.objects = {key: item for key, item in view.objects.items() if item[1] in visible}

        command = json.loads(self.callback(json.dumps(paused)))
        self.mode = command["mode"]
        if self.mode == "stop":
            recorder.location = (frame, frame.f_lineno)
            raise DebugStopped("Debugging stopped before executing this line.")
        if self.mode not in ("into", "over", "out", "continue"):
            raise ValueError("Unknown debugger command.")
        self.lines = set(command.get("lines", ()))
        self.targets = set(chain if self.mode == "over" else chain[1:]) if self.mode in ("over", "out") else set()


def run_practice(src: str, size: int, values: list[int], trace: bool = True,
                 debug=None, start_call: int = 0) -> dict:
    """Construct once, then collect the user's successive results and optional playback."""
    scope = _namespace()
    recorder = _Recorder(trace)
    output = _Output()
    results, error = [], None
    if debug is not None:
        recorder.debugger = _Debugger(debug, output, results, start_call, src)
    previous = sys.gettrace()
    method = None
    try:
        with contextlib.redirect_stdout(output):
            program = compile(src, _SOURCE, "exec", dont_inherit=True)
            sys.settrace(recorder.visit)
            exec(program, scope)
            cls = scope.get("MovingAverage")
            if not isinstance(cls, type):
                raise TypeError("Define a class named MovingAverage.")
            recorder.recording = True
            method = cls.__init__
            recorder.owner = cls(size)
            for recorder.call, value in enumerate(values, 1):
                method = getattr(recorder.owner, "next", None)
                if not callable(method):
                    raise TypeError("MovingAverage needs a callable next method.")
                answer = method(value)
                if (type(answer) is int and answer.bit_length() <= 512) or (
                        type(answer) is float and math.isfinite(answer)):
                    results.append(answer)
                else:
                    results.append(_short(_text(answer)))
    except BaseException as exc:
        sys.settrace(previous)
        frame, line = None, None
        tb = exc.__traceback__
        while tb:
            if tb.tb_frame.f_code.co_filename == _SOURCE:
                frame, line = tb.tb_frame, tb.tb_lineno
            tb = tb.tb_next
        if isinstance(exc, SyntaxError):
            line, message = exc.lineno, exc.msg
        else:
            try:
                message = str(exc)
            except BaseException:
                message = "Unable to display this exception."
        if recorder.location:
            frame, line = recorder.location
        if not line:
            line = getattr(getattr(method, "__code__", None), "co_firstlineno", None)
        error = {"type": type(exc).__name__, "message": _short(message, 500),
                 "line": line, "call": recorder.call, "setup": not recorder.recording}
        if line and recorder.recording:
            recorder.capture(frame, line, "error")
    finally:
        sys.settrace(previous)
    return {"frames": recorder.frames, "results": results, "stdout": output.text,
            "error": error, "truncated": recorder.truncated or output.clipped}
