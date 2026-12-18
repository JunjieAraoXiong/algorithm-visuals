"""Package a standalone learning workspace with its offline dependencies."""
import base64
import html
import json
import re
import subprocess
import sys
from pathlib import Path

src = Path(__file__).resolve().parent


def read(name):
    return (src / name).read_text()


def script(source):
    return re.sub(r"</script", lambda match: r"<\/script", source, flags=re.I)


def stylesheet():
    style = read("style.css")
    for name in ("tokens", "base"):
        style = style.replace(f'@import url("./{name}.css");', read(name + ".css"))
    for font in (src / "assets").glob("*.woff2"):
        encoded = base64.b64encode(font.read_bytes()).decode()
        style = style.replace(f"assets/{font.name}", "data:font/woff2;base64," + encoded)
    return style + "\n" + read("ide.css")


def icon(match):
    name = match[1]
    body = icons[name]
    return (f'<svg class="icon i-{name}" viewBox="0 0 24 24" aria-hidden="true" '
            f'focusable="false">{body}</svg>')


# Keep the prototype independent of the catalog build.
subprocess.run(["node", "build.mjs"], cwd=src / "editor", check=True)
subprocess.run([sys.executable, "build.py"], cwd=src / "engine", check=True)

icons = json.loads(read("assets/icons.json"))
page = re.sub(r'\[\[([a-z0-9-]+)\]\]', icon, read("shell.html"))
notices = [read("editor/licenses.txt"), read("engine/licenses.txt")]
notices += [p.stem + "\n" + p.read_text() for p in sorted((src / "assets").glob("*.license"))]
for token, replacement in (
    ("/* MAIN_STYLE */", stylesheet()),
    ("/* EDITOR */", script(read("editor/editor.js"))),
    ("/* ENGINE */", script(read("engine/engine.js"))),
    ("@@ADAPTER@@", script(json.dumps(read("runner.py"), ensure_ascii=False))),
    ("/* APP */", script("\n".join(map(read, ("app.js", "ide.js", "cases.js", "controls.js"))))),
    ("@@NOTICES@@", html.escape("\n\n".join(notices))),
):
    assert page.count(token) == 1
    page = page.replace(token, replacement)
out = src.parent / "moving-average.html"
staged = out.with_suffix(".html.tmp")
staged.write_text(page)
staged.replace(out)
print(out, out.stat().st_size)
