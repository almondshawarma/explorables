"""A tiny local web server that never caches, so saving a file is enough to see it."""
import http.server
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}

    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(ROOT), **k)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    print("Explorables are at http://localhost:4400/preview.html   (Ctrl+C to stop)")
    http.server.ThreadingHTTPServer(("127.0.0.1", 4400), Handler).serve_forever()
