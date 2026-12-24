"""Exercise the actual localized Next pages against an isolated unavailable API."""
import json
import os
from pathlib import Path
import socket
import subprocess
import tempfile
import threading
import time
from urllib.error import HTTPError, URLError
from urllib.request import urlopen
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import expect, sync_playwright


class Fixture(BaseHTTPRequestHandler):
    paths = []
    release = threading.Event()

    def do_GET(self):
        self.paths.append(self.path)
        # Keep the socket open without sending even HTTP headers until the test ends.
        self.release.wait()

    def log_message(self, *_):
        pass



def check_process_health(base):
    with urlopen(f'{base}/api/healthz', timeout=5) as health:
        assert health.status == 200
        assert health.url == f'{base}/api/healthz', health.url
        assert health.headers.get('Cache-Control') == 'no-store'
        assert json.load(health) == {'status': 'ok'}


def main():
    frontend = Path(__file__).resolve().parent.parent
    with ThreadingHTTPServer(('127.0.0.1', 0), Fixture) as backend:
        thread = threading.Thread(target=backend.serve_forever, daemon=True)
        thread.start()
        with socket.socket() as slot:
            slot.bind(('127.0.0.1', 0))
            frontend_port = slot.getsockname()[1]
        base = f'http://127.0.0.1:{frontend_port}'
        with tempfile.TemporaryFile(mode='w+') as log:
            server = subprocess.Popen(
                [str(frontend / 'node_modules/.bin/next'), 'dev', '--hostname', '127.0.0.1', '--port', str(frontend_port)],
                cwd=frontend, stdout=log, stderr=subprocess.STDOUT,
                env={**os.environ, 'BOOKING_API_URL': f'http://127.0.0.1:{backend.server_port}/api/v1'},
            )
            try:
                deadline = time.monotonic() + 20
                while True:
                    if server.poll() is not None or time.monotonic() > deadline:
                        raise RuntimeError('Isolated Next server did not start')
                    try:
                        check_process_health(base)
                        break
                    except HTTPError as error:
                        raise AssertionError(f'Expected direct frontend health response, got HTTP {error.code}') from error
                    except (URLError, TimeoutError):
                        time.sleep(.25)
                assert not Fixture.paths, Fixture.paths
                print('Frontend process health passed without contacting catalogue', flush=True)
                with sync_playwright() as playwright:
                    opts = {}
                    if os.environ.get('TEST_CHROMIUM_EXECUTABLE'):
                        opts['executable_path'] = os.environ['TEST_CHROMIUM_EXECUTABLE']
                    with playwright.chromium.launch(**opts) as browser:
                        for locale in ('en', 'ar'):
                            text = json.loads((frontend / 'messages' / f'{locale}.json').read_text())
                            for width in (390, 1280):
                                page = browser.new_page(viewport={'width': width, 'height': 850})
                                home = page.goto(f'{base}/{locale}', wait_until='domcontentloaded', timeout=55_000)
                                assert home.status == 200, (locale, width, home.status)
                                assert page.locator('h1').inner_text() == text['hero']['title']
                                assert page.get_by_text(text['services']['empty'], exact=True).is_visible()
                                pricing = page.goto(f'{base}/{locale}/pricing', wait_until='domcontentloaded', timeout=55_000)
                                assert pricing.status == 200, (locale, width, pricing.status)
                                plans = page.locator('#plans')
                                # The streamed section can arrive after DOMContentLoaded.
                                expect(plans.get_by_role('heading', name=text['pricing']['plans']['title'], exact=True)).to_be_visible(timeout=10000)
                                for plan in ('subLocal', 'subIntl'):
                                    expect(plans.get_by_text(text['pricing']['plans'][plan]['price'], exact=True)).to_be_visible(timeout=10000)
                                print(f'{locale} {width}: homepage fallback and local pricing content passed', flush=True)
                                page.close()
                assert {'/api/v1/services', '/api/v1/staff'}.issubset(Fixture.paths), Fixture.paths
                observed_calls = list(Fixture.paths)
                check_process_health(base)
                assert Fixture.paths == observed_calls, Fixture.paths
                print('Frontend process health still passed while catalogue sockets were stalled', flush=True)
            except Exception:
                log.seek(0)
                print(log.read())
                raise
            finally:
                server.terminate()
                try:
                    server.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    server.kill()
                    server.wait()
                Fixture.release.set()
                backend.shutdown()
                thread.join(timeout=3)


if __name__ == '__main__':
    main()
