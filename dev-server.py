#!/usr/bin/env python3
"""Local preview server that behaves like Cloudflare Pages.

/about serves about.html, and an unknown path serves 404.html with a 404
status. Plain `python3 -m http.server` does neither, so the site's
extensionless links break there.

Usage: python3 dev-server.py [port]   (default 8000)
"""
import os
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def translate_path(self, path):
        fs_path = super().translate_path(path)
        if not os.path.exists(fs_path) and os.path.isfile(fs_path + '.html'):
            return fs_path + '.html'
        return fs_path

    def send_error(self, code, message=None, explain=None):
        not_found_page = os.path.join(ROOT, '404.html')
        if code != 404 or not os.path.isfile(not_found_page):
            super().send_error(code, message, explain)
            return
        with open(not_found_page, 'rb') as f:
            body = f.read()
        self.send_response(404)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(body)


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    print(f'Serving {ROOT} at http://localhost:{port}')
    ThreadingHTTPServer(('', port), Handler).serve_forever()
