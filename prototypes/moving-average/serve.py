"""Serve only the bundled practice page on the learner's loopback interface."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys
from urllib.parse import urlsplit
from urllib.request import urlopen
import webbrowser

artifact = Path(__file__).resolve().parent.parent / "moving-average.html"
address = ("127.0.0.1", 8346)
url = f"http://{address[0]}:{address[1]}/{artifact.name}"


class Preview(BaseHTTPRequestHandler):
    def do_GET(self):
        if urlsplit(self.path).path not in ("/", "/" + artifact.name):
            self.send_error(404)
            return
        body = artifact.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Cross-Origin-Opener-Policy", "same-origin")
        self.send_header("Cross-Origin-Embedder-Policy", "require-corp")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Practice-Page", artifact.name)
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass


if __name__ == "__main__":
    launch = "--open" in sys.argv
    try:
        server = ThreadingHTTPServer(address, Preview)
    except OSError:
        if not launch:
            raise
        with urlopen(url, timeout=2) as existing:
            if existing.headers.get("X-Practice-Page") != artifact.name:
                raise
        webbrowser.open(url)
    else:
        print(url)
        if launch:
            webbrowser.open(url)
        with server:
            server.serve_forever()
