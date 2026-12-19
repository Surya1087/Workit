import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { chromium } from 'playwright-core';
import { build } from 'vite';

let browser;
const assets = new Map();
before(async () => {
  process.env.VITE_API_BASE_URL = '/api';
  process.env.VITE_CLERK_PUBLISHABLE_KEY = 'mock';
  const { output } = await build({
    logLevel: 'error',
    resolve: { alias: {
      '@clerk/clerk-react': import.meta.dirname + '/fixtures/auth.mjs',
      'socket.io-client': import.meta.dirname + '/fixtures/socket.mjs',
    } },
    build: { write: false },
  });
  const types = { js: 'text/javascript', css: 'text/css', html: 'text/html', svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2' };
  for (const file of output) {
    assets.set('/' + file.fileName, {
      body: file.code ?? Buffer.from(file.source),
      contentType: types[file.fileName.split('.').pop()],
    });
  }
  browser = await chromium.launch({ channel: 'chrome' });
});
after(() => browser?.close());

async function open(t, path, handlers, signedIn = true) {
  const page = await browser.newPage();
  page.setDefaultTimeout(6000);
  const errors = [];
  const calls = [];
  page.on('pageerror', error => errors.push(error.message));
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  if (signedIn) await page.addInitScript(() => localStorage.setItem('account', 'user'));
  await page.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== 'https://workit.test') return route.abort();
    if (!url.pathname.startsWith('/api/')) {
      if (url.pathname === '/workit.svg') return route.fulfill({ path: 'public/workit.svg' });
      return route.fulfill(assets.get(url.pathname) ?? assets.get('/index.html'));
    }
    const key = request.method() + ' ' + url.pathname.slice(4);
    calls.push(key);
    const ok = (data, meta) => route.fulfill({ json: { data, total: data?.length, ...meta } });
    const fail = status => route.fulfill({ status, json: { error: 'Try again' } });
    if (key === 'GET /auth/me' && signedIn) return ok({ id: 'u' });
    if (!handlers[key]) {
      errors.push('Unexpected request ' + key);
      return fail(500);
    }
    return handlers[key](ok, fail, request.postDataJSON(), url.searchParams);
  });
  await page.goto('https://workit.test' + path);
  const button = name => page.getByRole('button', { name, exact: true });
  return { page, button, calls };
}

const gig = { id: '1', title: 'Studio website', description: 'Create a booking page',
  budget: 500, status: 'open', createdAt: new Date(), ownerId: 'owner', isOwner: false };
const proposal = { id: 'b', gig, status: 'pending', price: 200, message: 'Available this week',
  freelancer: { name: 'Alex' }, createdAt: new Date() };

test('posting opens the new gig and reuses the account profile', async t => {
  let posted;
  const { page, button, calls } = await open(t, '/gigs/new', {
    'POST /gigs': (ok, fail, body) => { posted = body; return ok({ id: '1' }); },
    'GET /gigs/1': ok => ok({ ...gig, isOwner: true }),
    'GET /bids/1': ok => ok([]),
  });
  await page.fill('#title', gig.title);
  await page.fill('#description', gig.description);
  await page.fill('#budget', '500');
  await button('Publish gig').click();
  await page.getByText('No bids yet').waitFor();
  assert.deepEqual(posted, { title: gig.title, description: gig.description, budget: 500 });
  assert.equal(calls.filter(key => key === 'GET /auth/me').length, 1);
});

test('a freelancer can submit, edit and withdraw a proposal', async t => {
  let bid;
  const save = (ok, fail, body) => {
    bid = { ...proposal, ...body };
    return ok(bid);
  };
  const { page, button } = await open(t, '/gigs/1', {
    'GET /gigs/1': ok => ok(gig),
    'GET /bids/my/1': (ok, fail) => bid ? ok(bid) : fail(404),
    'POST /bids': save,
    'PUT /bids/b': save,
    'GET /bids/my': ok => ok(bid ? [bid] : []),
    'DELETE /bids/b': ok => { bid = null; return ok(null); },
  });
  await page.fill('#message', proposal.message);
  await page.fill('#price', '200');
  await button('Submit proposal').click();
  await page.getByText('Your proposal has been submitted.').waitFor();
  assert.equal(bid.gigId, '1');
  await page.fill('#price', '250');
  await button('Update proposal').click();
  await page.getByText('Your proposal has been updated.').waitFor();
  assert.equal(bid.price, 250);
  await page.getByRole('link', { name: 'Your bids' }).click();
  await button('Withdraw bid').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Withdraw bid' }).click();
  await page.getByText('No bids yet').waitFor();
  assert.equal(bid, null);
  await page.goBack();
  await button('Submit proposal').waitFor();
});

test('hiring requires confirmation and refreshes the gig and received bids', async t => {
  let hires = 0;
  const { page, button } = await open(t, '/gigs/1', {
    'GET /gigs/1': ok => ok({ ...gig, isOwner: true, status: hires ? 'assigned' : 'open' }),
    'GET /bids/1': ok => ok([{ ...proposal, status: hires ? 'hired' : 'pending' }]),
    'GET /gigs/1/milestones': ok => ok([]),
    'PATCH /bids/b/hire': ok => { hires++; return ok(null); },
  });
  await button('Hire').click();
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
  assert.equal(hires, 0);
  await button('Hire').click();
  await button('Confirm hire').click();
  await page.getByText('assigned', { exact: true }).waitFor();
  await page.getByText('hired', { exact: true }).waitFor();
  assert.equal(hires, 1);
});

test('messages keep pending sends, drafts and retries with the right recipient', async t => {
  const sends = [];
  const pending = Promise.withResolvers();
  const { page, button, calls } = await open(t, '/messages?user=a', {
    'GET /messages': ok => ok([{ userId: 'a', userName: 'Alice' }, { userId: 'b', userName: 'Bob' }]),
    'GET /users/a': ok => ok({ id: 'a', name: 'Alice' }),
    'GET /users/b': ok => ok({ id: 'b', name: 'Bob' }),
    'GET /messages/a': ok => ok([]),
    'GET /messages/b': ok => ok([]),
    'PUT /messages/a/read': ok => ok(null),
    'POST /messages': async (ok, fail, body) => {
      sends.push(body);
      if (sends.length === 1) return fail(500);
      await pending.promise;
      return ok({ ...body, senderId: 'u', id: 'm', createdAt: new Date() });
    },
  });
  const input = page.getByRole('textbox', { name: 'Message' });
  await input.fill('Hi Alice');
  await input.press('Enter');
  await button('Retry').click();
  await button('Sending…').waitFor();
  await button('Bob').click();
  await page.getByRole('heading', { name: 'Bob' }).waitFor();
  await input.fill('Bob draft');
  await button('Alice').click();
  await button('Sending…').waitFor();
  pending.resolve();
  const log = page.getByRole('log');
  await log.getByText('Hi Alice').waitFor();
  assert.equal(await input.inputValue(), '');
  await page.evaluate(() => window.socket.emit('message:new', {
    id: 'reply', senderId: 'a', senderName: 'Alice', content: 'Hello', createdAt: new Date(),
  }));
  await log.getByText('Hello').waitFor();
  await button('Bob').click();
  await page.getByRole('heading', { name: 'Bob' }).waitFor();
  assert.equal(await input.inputValue(), 'Bob draft');
  assert.deepEqual(sends, Array(2).fill({ receiverId: 'a', content: 'Hi Alice' }));
  assert.equal(calls.filter(key => key === 'GET /messages/a').length, 1);
});

test('guest landing page defers private routes and reuses the latest gigs', async t => {
  const { page, calls } = await open(t, '/', {
    'GET /gigs': ok => ok([gig]),
    'GET /gigs/1': ok => ok(gig),
  }, false);
  const project = page.getByRole('link', { name: gig.title });
  await project.waitFor();
  const resources = await page.evaluate(() => performance.getEntriesByType('resource').map(r => r.name));
  assert.ok(resources.some(url => url.endsWith('.js')));
  assert.ok(!resources.some(url => /\/(SignedInAccount|Messages|GigDetail|BidsDashboard|GigOwnerDashboard)-/.test(url)));
  await project.click();
  await page.getByRole('link', { name: 'Sign in to bid' }).waitFor();
  await page.goBack();
  await project.waitFor();
  assert.deepEqual(calls, ['GET /gigs', 'GET /gigs/1']);
});

test('a failed route download offers a working reload', async t => {
  const { page, button } = await open(t, '/', {
    'GET /gigs': ok => ok([gig]),
    'GET /gigs/1': ok => ok(gig),
  }, false);
  await page.route('**/GigDetail-*.js', route => route.abort(), { times: 1 });
  await page.getByRole('link', { name: gig.title }).click();
  await page.getByRole('alert').waitFor();
  await button('Retry').click();
  await page.getByRole('link', { name: 'Sign in to bid' }).waitFor();
});

test('older messages preserve scroll, retry a failed page and keep live arrivals', async t => {
  const messages = Array.from({ length: 123 }, (_, i) => ({
    _id: String(i), senderId: 'a', content: 'Message ' + i, createdAt: new Date(),
  }));
  const pending = Promise.withResolvers();
  let failed = false;
  const { page, button } = await open(t, '/messages?user=a', {
    'GET /messages': ok => ok([{ userId: 'a', userName: 'Alice' }]),
    'GET /users/a': ok => ok({ id: 'a', name: 'Alice' }),
    'PUT /messages/a/read': ok => ok(null),
    'GET /messages/a': async (ok, fail, body, params) => {
      const cursor = params.get('before');
      if (!cursor) return ok(messages.slice(73), { nextCursor: 'first' });
      if (cursor === 'first') {
        if (!failed) {
          failed = true;
          return fail(500);
        }
        await pending.promise;
        return ok(messages.slice(23, 73), { nextCursor: 'second' });
      }
      if (cursor === 'second') return ok(messages.slice(0, 23), { nextCursor: null });
      return fail(400);
    },
  });
  const log = page.getByRole('log');
  const rows = log.locator('[data-message] p:first-child');
  const older = button('Load older messages');
  await older.waitFor();
  assert.equal(await rows.count(), 50);
  assert.ok(await log.evaluate(el => el.scrollTop > 0));
  await log.evaluate(el => { el.scrollTop = 0; });
  await older.click();
  await log.getByRole('alert').waitFor();
  await button('Retry').click();
  await page.evaluate(() => window.socket.emit('message:new', {
    id: 'live', senderId: 'a', senderName: 'Alice', content: 'Live reply', createdAt: new Date(),
  }));
  await log.getByText('Live reply').waitFor();
  const anchor = log.getByText('Message 73', { exact: true });
  const top = (await anchor.boundingBox()).y;
  pending.resolve();
  await log.getByText('Message 23', { exact: true }).waitFor();
  assert.ok(Math.abs((await anchor.boundingBox()).y - top) < 2);
  await log.evaluate(el => { el.scrollTop = 0; });
  await older.click();
  await log.getByText('Message 0', { exact: true }).waitFor();
  assert.deepEqual(await rows.allTextContents(), [...messages.map(m => m.content), 'Live reply']);
  assert.equal(await older.count(), 0);
});

test('saved gigs survive reload and can be removed from the saved page', async t => {
  let saved = false;
  const { page, button } = await open(t, '/gigs', {
    'GET /saved-gigs': ok => ok(saved ? [gig] : []),
    'GET /gigs': (ok, fail, body, query) => ok(query.get('ids') === '' ? [] : [gig]),
    'POST /saved-gigs/1': ok => { saved = true; return ok({ gigId: '1' }); },
    'DELETE /saved-gigs/1': ok => { saved = false; return ok({ removed: true }); },
  });
  await button('Save gig: Studio website').click();
  await page.locator('button[aria-pressed=true][aria-label^="Save gig"]').waitFor();
  await page.getByRole('link', { name: 'Saved gigs' }).click();
  await page.getByRole('heading', { name: 'Saved gigs' }).waitFor();
  await page.reload();
  await button('Save gig: Studio website').click();
  await page.getByText('No saved gigs').waitFor();
  assert.equal(saved, false);
});

test('workspace search opens the editable profile and saves a portfolio', async t => {
  let profile = {};
  const { page, button } = await open(t, '/', {
    'GET /gigs': ok => ok([]),
    'GET /users/me/profile': ok => ok(profile),
    'PATCH /users/me/profile': (ok, fail, body) => { profile = body; return ok(body); },
  });
  await button('Search workspace').click();
  await page.fill('#workspace', 'Profile');
  await page.press('#workspace', 'Enter');
  await page.fill('#bio', 'Product designer');
  await page.fill('#skills', 'Design, React');
  await button('Add item').click();
  await page.getByLabel('Project title').fill('Studio');
  await button('Save profile').click();
  await page.getByText('Profile saved successfully.').waitFor();
  await page.reload();
  assert.equal(await page.inputValue('#bio'), 'Product designer');
  assert.deepEqual(profile.skills, ['Design', 'React']);
  assert.equal(await page.getByLabel('Project title').inputValue(), 'Studio');
});

test('the hired freelancer can revise and submit a milestone', async t => {
  let milestone = { _id: 'm', title: 'First draft', amount: 100, status: 'changes_requested' };
  const { page, button } = await open(t, '/gigs/1', {
    'GET /gigs/1': ok => ok({ ...gig, status: 'assigned' }),
    'GET /bids/my/1': ok => ok({ ...proposal, status: 'hired' }),
    'GET /gigs/1/milestones': ok => ok([milestone]),
    'PATCH /milestones/m': (ok, fail, body) => {
      milestone = { ...milestone, ...body };
      return ok(milestone);
    },
  });
  await button('Start').click();
  await button('Submit for review').click();
  await page.getByText('Submitted', { exact: true }).waitFor();
  assert.equal(milestone.status, 'submitted');
  assert.equal(await button('Approve').count(), 0);
});

test('homepage search and skill shortcuts carry the query into Browse gigs', async t => {
  const queries = [];
  const { page } = await open(t, '/', {
    'GET /gigs': (ok, fail, body, params) => {
      queries.push(params.get('search'));
      return ok([gig]);
    },
  }, false);
  await page.getByRole('searchbox').fill('C++ & design');
  await page.getByRole('searchbox').press('Enter');
  await page.getByRole('heading', { name: 'Browse gigs' }).waitFor();
  await page.getByRole('article').waitFor();
  assert.equal(queries.at(-1), 'C++ & design');
  await page.goBack();
  await page.getByRole('link', { name: 'Design', exact: true }).click();
  await page.getByRole('heading', { name: 'Browse gigs' }).waitFor();
  await page.getByRole('article').waitFor();
  assert.equal(queries.at(-1), 'Design');
});
