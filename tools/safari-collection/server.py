#!/usr/bin/env python3
"""Loopback-only collector; each experiment run is an append-only JSONL file."""
import argparse, http.server, json, pathlib, re, time, mimetypes
p=argparse.ArgumentParser()
p.add_argument('--port',type=int,default=4388)
p.add_argument('--output',type=pathlib.Path,required=True)
p.add_argument('--demo-dir',type=pathlib.Path)
a=p.parse_args(); a.output.mkdir(parents=True,exist_ok=True)
base=pathlib.Path(__file__).parent
probe=(base/'probe.html').read_bytes()
observer=(base/'demo-observer.js').read_bytes()
class Handler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        route=self.path.split('?')[0]
        if route in ('/','/probe.html'):
            data=probe;mime='text/html; charset=utf-8'
        elif route=='/demo-observer.js':
            data=observer;mime='text/javascript'
        elif route=='/demo' and a.demo_dir:
            data=(a.demo_dir/'index.html').read_bytes().replace(b'</body>',b'<script src="/demo-observer.js"></script></body>')
            mime='text/html; charset=utf-8'
        elif route.startswith('/assets/') and a.demo_dir:
            path=(a.demo_dir/route.lstrip('/')).resolve()
            if not path.is_relative_to((a.demo_dir/'assets').resolve()) or not path.is_file():
                self.send_error(404);return
            data=path.read_bytes();mime=mimetypes.guess_type(str(path))[0] or 'application/octet-stream'
        else:
            self.send_error(404);return
        self.send_response(200);self.send_header('Content-Type',mime);self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(data)
    def do_POST(self):
        if self.path!='/sample':self.send_error(404);return
        try:
            length=int(self.headers.get('Content-Length','0'))
            if not 0<length<=20000:raise ValueError('length')
            d=json.loads(self.rfile.read(length));id=d['run']
            if not isinstance(id,str) or not re.fullmatch(r'[A-Za-z0-9_-]{1,150}',id):raise ValueError('invalid identifier')
            d['serverTimestamp']=time.time()
            with (a.output/(id+'.jsonl')).open('a',encoding='utf-8') as f:f.write(json.dumps(d,separators=(',',':'))+'\n')
        except (ValueError,KeyError,TypeError):self.send_error(400);return
        self.send_response(204);self.end_headers()
    def log_message(self,*args):pass
http.server.HTTPServer(('127.0.0.1',a.port),Handler).serve_forever()
