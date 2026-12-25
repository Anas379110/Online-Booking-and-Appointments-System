"""Verify the localized homepage against an isolated catalogue fixture."""
import json
import os
from pathlib import Path
import socket
import subprocess
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import urlopen
from urllib.error import URLError

from playwright.sync_api import expect, sync_playwright

SERVICE = dict(id='fixture-service', slug='massage', name='Fixture Massage', nameAr='خدمة الاختبار',
               description='Fixture text', descriptionAr='نص الاختبار', durationMin=30,
               bufferMin=0, priceCents=2200, currency='USD')
MEMBER = dict(id='fixture-member', name='Fixture Member', nameAr='عضو الاختبار', title='Therapist',
              titleAr='أخصائي', bio='Fixture profile', bioAr='ملف الاختبار')
UNAVAILABLE = {'en': ('We couldn’t load the service list', 'We couldn’t load team profiles'),
               'ar': ('تعذّر تحميل قائمة الخدمات', 'تعذّر تحميل ملفات الفريق')}

class Catalogue(BaseHTTPRequestHandler):
    responses = {}
    calls = []

    def do_GET(self):
        self.calls.append(self.path)
        status, items = self.responses.get(self.path, (404, []))
        body = json.dumps(items).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *_):
        pass


def main():
    frontend = Path(__file__).resolve().parent.parent
    proof = os.environ.get('RIMAL_TEST_SCREENSHOTS')
    scenarios = {'services-failed': ((503, []), (200, [MEMBER])),
                 'staff-failed': ((200, [SERVICE]), (503, [])),
                 'empty': ((200, []), (200, [])),
                 'populated': ((200, [SERVICE]), (200, [MEMBER])),
                 'both-failed': ((503, []), (503, []))}
    endpoints = ('/api/v1/services', '/api/v1/staff')
    with ThreadingHTTPServer(('127.0.0.1', 0), Catalogue) as upstream, tempfile.TemporaryFile(mode='w+') as log:
        upstream_thread = threading.Thread(target=upstream.serve_forever, daemon=True)
        upstream_thread.start()
        with socket.socket() as reservation:
            reservation.bind(('127.0.0.1', 0))
            port = reservation.getsockname()[1]
        base = f'http://127.0.0.1:{port}'
        env = {**os.environ, 'BOOKING_API_URL': f'http://127.0.0.1:{upstream.server_port}/api/v1',
               'NEXT_TELEMETRY_DISABLED': '1'}
        app = subprocess.Popen([str(frontend / 'node_modules/.bin/next'), os.environ.get('RIMAL_TEST_NEXT_MODE', 'start'),
                                '--hostname', '127.0.0.1', '--port', str(port)], cwd=frontend,
                               stdout=log, stderr=subprocess.STDOUT, env=env)
        try:
            deadline = time.monotonic() + 35
            while True:
                if app.poll() is not None or time.monotonic() > deadline:
                    raise RuntimeError('Next service did not start')
                try:
                    with urlopen(f'{base}/api/healthz', timeout=3) as health:
                        assert health.status == 200 and health.headers.get('Cache-Control') == 'no-store'
                        assert json.load(health) == {'status': 'ok'}
                    break
                except (URLError, TimeoutError):
                    time.sleep(.25)
            assert not Catalogue.calls
            with sync_playwright() as p:
                launch = {'executable_path': os.environ['TEST_CHROMIUM_EXECUTABLE']} if os.environ.get('TEST_CHROMIUM_EXECUTABLE') else {}
                browser = p.chromium.launch(headless=not bool(os.environ.get('RIMAL_TEST_HEADFUL')), **launch)
                for locale in ('en', 'ar'):
                    messages = json.loads((frontend / 'messages' / f'{locale}.json').read_text())
                    values = [SERVICE['nameAr' if locale == 'ar' else 'name'], MEMBER['nameAr' if locale == 'ar' else 'name']]
                    empties = [messages['services']['empty'], messages['team']['empty']]
                    for width in (320, 390, 1280):
                        for scenario, responses in scenarios.items():
                            Catalogue.responses = dict(zip(endpoints, responses))
                            before = len(Catalogue.calls)
                            page = browser.new_page(viewport=dict(width=width, height=900)); errors = []
                            page.on('pageerror', lambda error: errors.append(str(error)))
                            # Do not count Next Link background prefetches as home requests.
                            page.route('**/*', lambda route: route.abort() if 'rsc' in route.request.headers else route.continue_())
                            response = page.goto(f'{base}/{locale}', wait_until='domcontentloaded', timeout=25000)
                            assert response.status == 200, (locale, width, scenario, response.status)
                            assert page.locator('html').get_attribute('dir') == ('rtl' if locale == 'ar' else 'ltr')
                            expect(page.get_by_role('heading', level=1)).to_have_text(messages['hero']['title'])
                            for i, (status, items) in enumerate(responses):
                                states = (UNAVAILABLE[locale][i], empties[i], values[i])
                                expected = 0 if status != 200 else (2 if items else 1)
                                for j, text in enumerate(states):
                                    if j == expected:
                                        expect(page.get_by_text(text, exact=True)).to_be_visible(timeout=3500)
                                    else:
                                        expect(page.get_by_text(text, exact=True)).to_have_count(0)
                            assert sorted(Catalogue.calls[before:]) == sorted(endpoints), (scenario, Catalogue.calls[before:])
                            assert not errors, errors
                            metrics = page.evaluate('({viewport: innerWidth, content: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth})')
                            assert metrics['viewport'] == width, (locale, width, scenario, metrics)
                            # A non-overlay scrollbar can reduce clientWidth below innerWidth.
                            assert metrics['scroll'] <= metrics['content'], (locale, width, scenario, metrics)
                            nav = page.locator('header nav')
                            for label in (messages['nav']['login'], 'English' if locale == 'ar' else 'العربية'):
                                control = nav.get_by_role('link', name=label, exact=True)
                                expect(control).to_be_visible()
                                box = control.bounding_box()
                                assert box and box['x'] >= 0 and box['x'] + box['width'] <= metrics['viewport'], (locale, width, scenario, label, box, metrics)
                            if proof and scenario == 'services-failed':
                                page.locator('header').screenshot(path=f'{proof}/header-{locale}-{width}.png', animations='disabled')
                                heading = page.get_by_role('heading', name=messages['sections']['services'], exact=True)
                                heading.locator('xpath=../..').screenshot(path=f'{proof}/{locale}-{width}.png', animations='disabled')
                            page.close()
                        print(f'{locale} {width}: 5 catalogue response scenarios', flush=True)
                browser.close()
        except Exception:
            log.seek(0)
            print(log.read())
            raise
        finally:
            app.terminate()
            try:
                app.wait(timeout=5)
            except subprocess.TimeoutExpired:
                app.kill(); app.wait()
            upstream.shutdown()
            upstream_thread.join(timeout=3)

if __name__ == '__main__':
    main()
