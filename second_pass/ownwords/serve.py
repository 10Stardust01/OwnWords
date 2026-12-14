"""Optional local test server, exposes only runtime assets. No logging or data API."""
from pathlib import Path
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
import mimetypes
BASE=Path(__file__).resolve().parent
EXTRAS={'timing.js','timing/values.js','clarify/clarify.js'}
ASSETS={'index.html','style.css','model/weights.js','model/engine.js','app.js','policy.js','eval/calibration.js','eval/keyboard.js','OwnWords.html'}
class Serve(BaseHTTPRequestHandler):
    def do_GET(self):
        name=self.path.split('?')[0].lstrip('/') or 'index.html'
        if name not in ASSETS | EXTRAS or not (BASE/name).is_file(): return self.send_error(404)
        data=(BASE/name).read_bytes()
        self.send_response(200)
        self.send_header('Content-Type',('text/javascript' if name.endswith('.js') else mimetypes.guess_type(name)[0])+'; charset=utf-8')
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Frame-Options','DENY')
        self.end_headers()
        self.wfile.write(data)
    def log_message(self,*args):pass
if __name__=='__main__':
    print('OwnWords at http://127.0.0.1:8783',flush=True)
    ThreadingHTTPServer(('127.0.0.1',8783),Serve).serve_forever()
