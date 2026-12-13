/* Embedded Pyodide 0.27.7 / CPython 3.12.7. Source and license notices bundled separately. */
(() => {
  'use strict';

  // Also used in the classic worker. atob supports browsers predating fromBase64.
  function decodeBase64(text) {
    if (Uint8Array.fromBase64) return Uint8Array.fromBase64(text);
    const contents = atob(text);
    const bytes = new Uint8Array(contents.length);
    for (let i = 0; i < contents.length; i++) bytes[i] = contents.charCodeAt(i);
    return bytes;
  }

  // Both ends use the same message numbers. Slot 0 is the wake-up flag,
  // slot 1 the count, and subsequent slots contain 1-based line numbers.
  const commands = ['into', 'over', 'out', 'continue', 'stop'];

  function workerMain(commands) {
    let python, runner;
    const send = self.postMessage.bind(self);
    async function init({source, wasm, stdlib, lock}) {
      // Pyodide builds the WASM URL from indexURL. Serve exactly its three
      // requests from memory, including when the document uses connect-src 'none'.
      const base = 'file:///embedded-python/';
      const files = new Map([
        [base + 'pyodide.asm.wasm', [wasm, 'application/wasm']],
        [base + 'python_stdlib.zip', [stdlib, 'application/zip']],
        [base + 'pyodide-lock.json', [lock, 'application/json']]
      ]);
      self.fetch = async input => {
        const url = input instanceof Request ? input.url : String(input);
        const file = files.get(url);
        if (!file) throw new Error('Offline Python cannot load external resources.');
        files.delete(url);
        return new Response(decodeBase64(file[0]), {headers: {'Content-Type': file[1]}});
      };
      python = await self.loadPyodide({
        indexURL: base,
        stdLibURL: base + 'python_stdlib.zip',
        lockFileURL: base + 'pyodide-lock.json',
        stdout() {}, stderr() {}
      });
      files.clear();
      runner = source;
    }

    let waiting;
    function pause(id, shared, json) {
      const frame = JSON.parse(json);
      if (shared) {
        // Only the Python worker blocks. An immediate reply before wait()
        // is safe because the mode has already changed in shared memory.
        Atomics.store(shared, 0, 0);
        send({id, frame});
        while (!Atomics.load(shared, 0)) Atomics.wait(shared, 0, 0);
        const mode = commands[Atomics.load(shared, 0) - 1];
        const lines = Array.from(shared.subarray(2, 2 + shared[1]));
        return JSON.stringify({mode, lines});
      }
      // JSPI suspends the current Python stack without requiring isolation.
      return new Promise(resolve => {
        waiting = {id, resolve};
        send({id, frame});
      });
    }

    async function execute({id, args, debug, shared, startCall}) {
      const globals = python.runPython('dict(__name__="__main__")');
      let invoke;
      try {
        python.runPython(runner, {globals, filename: 'practice.py'});
        globals.set('_practice_args_json', JSON.stringify(args));
        if (debug) {
          globals.set('_worker_pause', frame => pause(id, shared, frame));
          if (startCall) globals.set('_practice_start_call', startCall);
          if (!shared) {
            python.runPython(
              'from pyodide.ffi import run_sync as _run_sync\n' +
              'def _practice_pause(frame):\n' +
              '    return _run_sync(_worker_pause(frame))',
              {globals, filename: 'bridge.py'}
            );
          }
        }
        const options = {globals, filename: 'invoke.py'};
        const debugArg = !debug ? '' : shared ? ', _worker_pause' : ', _practice_pause';
        const startArg = debug && startCall ? ', start_call=_practice_start_call' : '';
        const expr = '_practice_json.dumps(run_practice(*_practice_json.loads(_practice_args_json)' +
          debugArg + startArg + '), allow_nan=False)';
        python.runPython('import json as _practice_json', options);
        if (!debug || shared) return JSON.parse(python.runPython(expr, options));
        invoke = python.runPython('lambda: ' + expr, options);
        return JSON.parse(await invoke.callPromising());
      } finally {
        invoke?.destroy();
        globals.destroy();
        waiting = null;
      }
    }

    async function request(data) {
      const {id} = data;
      try {
        if (id === 0) {
          await init(data);
          send({id});
        } else {
          send({id, result: await execute(data)});
        }
      } catch (error) {
        send({id, error: String(error?.message || error)});
      }
    }

    let queue = Promise.resolve();
    self.onmessage = ({data}) => {
      if (data.resume) {
        if (waiting?.id === data.id) {
          waiting.resolve(JSON.stringify(data.resume));
          waiting = null;
        }
        return;
      }
      // A suspended JSPI stack must finish before Python starts a new job.
      queue = queue.then(() => request(data));
    };
  }

  const runtime = __BASE64_PAYLOAD__;

  window.createPythonEngine = function createPythonEngine(pythonSourceString) {
    let worker, workerURL, finished, nextID = 1;
    const atomics = self.crossOriginIsolated && typeof SharedArrayBuffer === 'function' &&
      typeof Atomics.wait === 'function';
    const jspi = typeof WebAssembly.promising === 'function' &&
      typeof WebAssembly.Suspending === 'function';
    const canDebug = !!(atomics || jspi);
    let paused = null;
    const pending = new Map();
    function releaseURL() {
      if (workerURL) URL.revokeObjectURL(workerURL);
      workerURL = null;
    }
    function close(reason) {
      if (finished) return;
      finished = reason;
      paused = null;
      worker?.terminate();
      releaseURL();
      for (const {reject} of pending.values()) reject(reason);
      pending.clear();
    }
    const ready = new Promise((resolve, reject) => {
      pending.set(0, {resolve, reject});
      try {
        const script = new Blob([
          decodeBase64(runtime.bootstrap), '\n',
          decodeBase64(runtime.asm), '\n',
          String(decodeBase64), '\n(', String(workerMain), ')(', JSON.stringify(commands), ');'
        ], {type: 'text/javascript'});
        workerURL = URL.createObjectURL(script);
        worker = new Worker(workerURL);
        worker.onerror = event => close(new Error(event.message || 'Python worker failed to start.'));
        worker.onmessageerror = () => close(new Error('Python worker message could not be read.'));
        worker.onmessage = ({data}) => {
          const reply = data && pending.get(data.id);
          if (!reply) return;
          if (reply.onPause && Object.hasOwn(data, 'frame')) {
            paused = reply;
            try {
              Promise.resolve(reply.onPause(data.frame)).catch(close);
            } catch (error) {
              close(error);
            }
            return;
          }
          pending.delete(data.id);
          if (data.id === 0) releaseURL();
          if (data.error) {
            const error = new Error(data.error);
            reply.reject(error);
            if (data.id === 0) close(error);
          } else {
            reply.resolve(data.result);
          }
        };
        worker.postMessage({
          id: 0, source: pythonSourceString, wasm: runtime.wasm, stdlib: runtime.stdlib, lock: runtime.lock
        });
      } catch (error) {
        close(error);
      }
    });
    ready.catch(() => {}); // Stopping an unused preloaded engine can reject readiness.
    async function submit(args, onPause, startCall = 0) {
      await ready;
      if (finished) throw finished;
      const debug = !!onPause;
      const shared = debug && atomics
        ? new Int32Array(new SharedArrayBuffer(4 * (args[0].length + 3))) : null;
      return new Promise((resolve, reject) => {
        const id = nextID++;
        pending.set(id, {id, resolve, reject, onPause, shared});
        try {
          worker.postMessage({id, args, debug, shared, startCall});
        } catch (error) {
          pending.delete(id);
          reject(error);
        }
      });
    }

    return {
      ready, canDebug,
      run(src, size, values, trace = true) {
        return submit([src, size, values, trace]);
      },
      async debug(src, size, values, onPause, startCall = 0) {
        if (!canDebug) throw new Error('Live debugging is unavailable in this browser.');
        if (typeof onPause !== 'function') throw new TypeError('onPause must be a function.');
        if (!Number.isSafeInteger(startCall) || startCall < 0) throw new RangeError('Invalid starting call.');
        return submit([src, size, values, true], onPause, startCall);
      },
      resume({mode, lines = []}) {
        if (!paused || finished) return false;
        const flag = commands.indexOf(mode) + 1;
        if (!flag) throw new RangeError('Unknown debugger command.');
        const {id, shared} = paused;
        const valid = [...new Set(lines)].filter(n => Number.isInteger(n) && n > 0 && n <= 0x7fffffff);
        if (shared) {
          if (valid.length > shared.length - 2) throw new RangeError('Too many breakpoints.');
          shared[1] = valid.length;
          shared.set(valid, 2);
          Atomics.store(shared, 0, flag);
          Atomics.notify(shared, 0);
        } else {
          worker.postMessage({id, resume: {mode, lines: valid}});
        }
        paused = null;
        return true;
      },
      stop() {
        close(new DOMException('Python execution stopped.', 'AbortError'));
      }
    };
  };
})();
