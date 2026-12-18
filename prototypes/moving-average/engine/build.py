import base64
import json
from pathlib import Path

package = Path("node_modules/pyodide")
runtime = {}
for key, filename in (('bootstrap', 'pyodide.js'), ('asm', 'pyodide.asm.js'),
                      ('wasm', 'pyodide.asm.wasm'), ('stdlib', 'python_stdlib.zip'),
                      ('lock', 'pyodide-lock.json')):
    data = (package / filename).read_bytes()
    if key == 'bootstrap':
        data = data.split(b'//# sourceMappingURL=')[0]
    runtime[key] = base64.b64encode(data).decode()
template = Path("engine.template.js").read_text()
engine = template.replace('__BASE64_PAYLOAD__', json.dumps(runtime, separators=(',', ':')))
assert '</script' not in engine.lower()
Path('engine.js').write_text(engine)
