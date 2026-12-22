import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {after, before, test} from 'node:test';
import {getPublicJson} from '../src/lib/public-json.ts';

let base;
const instance = createServer((req, res) => {
  if (req.url === '/stalled-headers') return;
  if (req.url === '/stalled-body') {
    res.writeHead(200, {'content-type': 'application/json'});
    res.write('{');
    return;
  }
  if (req.url === '/unavailable') res.statusCode = 503;
  res.end(req.url === '/invalid' ? 'not JSON' : JSON.stringify([{id: 'test-record'}]));
});
before(async () => {
  await new Promise(resolve => instance.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${instance.address().port}`;
});
after(async () => {
  instance.closeAllConnections();
  await new Promise((resolve, reject) => instance.close(error => error ? reject(error) : resolve()));
});

test('returns original successful public catalogue data', async () => {
  assert.deepEqual(await getPublicJson(`${base}/success`), [{id: 'test-record'}]);
});
for (const path of ['stalled-headers', 'stalled-body']) {
  test(`falls back to null for ${path} without hanging the page`, {timeout: 2_000}, async () => {
    assert.equal(await getPublicJson(`${base}/${path}`, 120), null);
  });
}
for (const path of ['unavailable', 'invalid']) {
  test(`preserves the empty fallback for ${path}`, async () => {
    assert.equal(await getPublicJson(`${base}/${path}`), null);
  });
}
