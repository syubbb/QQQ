"""Serve the static package with the same /QQQ/ base path as GitHub Pages."""
import argparse
import http.server
import os
from pathlib import Path
from urllib.parse import urlsplit
parser=argparse.ArgumentParser()
parser.add_argument('--host',default='0.0.0.0')
parser.add_argument('--port',type=int,default=4173)
parser.add_argument('--strictPort',action='store_true')
a=parser.parse_args()
os.chdir(Path(__file__).resolve().parents[1])
class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.woff2':'font/woff2','.webp':'image/webp'}
    def do_GET(self):
        if urlsplit(self.path).path=='/':
            self.send_response(302);self.send_header('Location','/QQQ/');self.end_headers();return
        if self.path.startswith('/QQQ/'):
            self.path=self.path[4:]
        super().do_GET()
http.server.ThreadingHTTPServer((a.host,a.port),Handler).serve_forever()
