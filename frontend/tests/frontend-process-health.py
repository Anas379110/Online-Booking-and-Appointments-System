"""Exercise the built Next server without any production network access."""
import json
import os
from pathlib import Path
import socket
import subprocess
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.error import HTTPError, URLError
from urllib.request import urlopen
from contextlib import suppress


class Catalogue(BaseHTTPRequestHandler):
    paths = []
    both_seen = threading.Event()
    release = threading.Event()

    def do_GET(self):
        self.paths.append(self.path)
        if {'/api/v1/services', '/api/v1/staff'}.issubset(self.paths):
            self.both_seen.set()
        self.release.wait(timeout=25)
        self.send_response(503)
        self.end_headers()

    def log_message(self, *_):
        pass


def check_health(url):
    with urlopen(url, timeout=5) as response:
        assert response.status == 200 and response.url == url
        assert response.headers.get('Cache-Control') == 'no-store'
        assert json.load(response) == {'status': 'ok'}


def main():
    frontend = Path(__file__).resolve().parent.parent
    with ThreadingHTTPServer(('127.0.0.1', 0), Catalogue) as catalogue:
        worker = threading.Thread(target=catalogue.serve_forever, daemon=True)
        worker.start()
        with socket.socket() as slot:
            slot.bind(('127.0.0.1', 0))
            port = slot.getsockname()[1]
        base = f'http://127.0.0.1:{port}'
        with tempfile.TemporaryFile(mode='w+') as log:
            app = subprocess.Popen([str(frontend / 'node_modules/.bin/next'), 'start', '--hostname', '127.0.0.1', '--port', str(port)], cwd=frontend, env={**os.environ, 'BOOKING_API_URL': f'http://127.0.0.1:{catalogue.server_port}/api/v1'}, stdout=log, stderr=subprocess.STDOUT)
            home = None
            try:
                deadline = time.monotonic() + 20
                while True:
                    try:
                        check_health(f'{base}/api/healthz')
                        break
                    except HTTPError as error:
                        raise AssertionError(f'Expected direct 200 from health path, received {error.code}') from error
                    except (URLError, TimeoutError):
                        if time.monotonic() >= deadline or app.poll() is not None:
                            raise
                        time.sleep(.2)
                assert not Catalogue.paths, Catalogue.paths

                def open_home():
                    with suppress(URLError, TimeoutError, ConnectionError):
                        with urlopen(f'{base}/en', timeout=20) as response:
                            response.read()

                home = threading.Thread(target=open_home, daemon=True)
                home.start()
                assert Catalogue.both_seen.wait(timeout=12), Catalogue.paths
                calls_started = list(Catalogue.paths)
                check_health(f'{base}/api/healthz')
                assert Catalogue.paths == calls_started, Catalogue.paths
                print('Production process health: direct 200, no-store, and no catalogue calls while both home catalogue requests were stalled')
            except Exception:
                log.seek(0)
                print(log.read())
                raise
            finally:
                Catalogue.release.set()
                if home is not None:
                    home.join(timeout=4)
                app.terminate()
                try:
                    app.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    app.kill()
                    app.wait()
                catalogue.shutdown()
                worker.join(timeout=3)


if __name__ == '__main__':
    main()
