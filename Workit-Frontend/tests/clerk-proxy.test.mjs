import assert from 'node:assert/strict';
import test from 'node:test';
import proxy from '../middleware.js';

const base = 'https://workit-neon.vercel.app/__clerk';
test('proxy keeps credentials on Clerk and preserves OAuth redirects and session cookies', async t => {
  const original = process.env.CLERK_SECRET_KEY;
  t.after(() => {
    if (original === undefined) delete process.env.CLERK_SECRET_KEY;
    else process.env.CLERK_SECRET_KEY = original;
  });
  delete process.env.CLERK_SECRET_KEY;
  assert.equal((await proxy(new Request(base + '/v1/client'))).status, 404);
  process.env.CLERK_SECRET_KEY = 'sk_live_mock';
  assert.equal((await proxy(new Request('https://preview.example/__clerk/v1'))).status, 404);
  assert.equal((await proxy(new Request(base + '/v1'))).status, 400);
  for (const headers of [{ 'x-forwarded-for': '192.0.2.1' }, { 'x-real-ip': '192.0.2.1, 192.0.2.2' }]) {
    assert.equal((await proxy(new Request(base + '/v1', { headers }))).status, 400);
  }
  const mock = t.mock.method(globalThis, 'fetch', async (target, options) => {
    assert.equal(target.origin, 'https://frontend-api.clerk.dev');
    assert.equal(target.search, '?a=1');
    assert.equal(options.redirect, 'manual');
    assert.equal(options.headers.get('clerk-secret-key'), 'sk_live_mock');
    assert.equal(options.headers.get('clerk-proxy-url'), base);
    assert.equal(options.headers.get('x-forwarded-for'), '192.0.2.1');
    assert.equal(options.headers.get('cookie'), 'session=test');
    assert.equal(await new Response(options.body).text(), 'form=data');
    return new Response(null, { status: 302, headers: [
      ['location', target.pathname === '/v1/client' ? '/v1/next' : 'https://accounts.google.com/'],
      ['set-cookie', 'a=b'], ['set-cookie', 'c=d'],
    ] });
  });
  for (const [path, destination] of [['/v1/client', base + '/v1/next'], ['//example.com/', 'https://accounts.google.com/']]) {
    const res = await proxy(new Request(base + path + '?a=1', {
      method: 'POST', body: 'form=data', headers: {
        'x-real-ip': '192.0.2.1', 'x-forwarded-for': 'spoof',
        'clerk-secret-key': 'spoof', cookie: 'session=test',
      },
    }));
    assert.equal(res.headers.get('location'), destination);
    assert.deepEqual(res.headers.getSetCookie(), ['a=b', 'c=d']);
    assert.match(res.headers.get('cache-control'), /no-store/);
  }
  assert.equal(mock.mock.callCount(), 2);
});

test('only temporary Clerk script failures get one retry', async t => {
  const saved = process.env.CLERK_SECRET_KEY;
  t.after(() => {
    if (saved === undefined) delete process.env.CLERK_SECRET_KEY;
    else process.env.CLERK_SECRET_KEY = saved;
  });
  process.env.CLERK_SECRET_KEY = 'sk_live_mock';
  const headers = { 'x-real-ip': '192.0.2.1' };
  const path = '/npm/@clerk/clerk-js@5/dist/clerk.browser.js';
  const outcomes = [502, 200, 0, 200, 503, 504, 403, 503, 502];
  t.mock.method(globalThis, 'fetch', async () => {
    const status = outcomes.shift();
    if (!status) throw new TypeError('Network failure');
    return new Response(null, { status });
  });
  for (const status of [200, 200, 504, 403]) {
    assert.equal((await proxy(new Request(base + path, { headers }))).status, status);
  }
  assert.equal((await proxy(new Request(base + '/v1/client', { headers }))).status, 503);
  assert.equal((await proxy(new Request(base + '/v1/client/sign_ins', { headers, method: 'POST' }))).status, 502);
  assert.equal(outcomes.length, 0);
});
