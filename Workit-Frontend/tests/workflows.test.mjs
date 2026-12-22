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
  if (signedIn) await page.addInitScript(() => { if (!sessionStorage.seeded) { localStorage.setItem('account', 'user'); sessionStorage.seeded = '1'; } });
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
    if (key === 'GET /auth/me' && signedIn && !handlers[key]) return ok({ id: 'u' });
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
    'GET /saved-gigs': ok => ok([]),
    'GET /bids/my/1': (ok, fail) => bid ? ok(bid) : fail(404),
    'POST /saved-gigs/1': ok => ok({ gigId: '1' }),
    'POST /bids': save,
    'PUT /bids/b': save,
    'GET /bids/my': ok => ok(bid ? [bid] : []),
    'DELETE /bids/b': ok => { bid = null; return ok(null); },
  });
  await button('Save gig').click();
  await button('Saved').waitFor();
  await page.fill('#message', proposal.message);
  await page.fill('#price', '200');
  await page.check('#shareProfile');
  await button('Submit proposal').click();
  await page.getByText('Your proposal has been submitted.').waitFor();
  assert.equal(bid.gigId, '1');
  assert.equal(bid.shareProfile, true);
  await page.uncheck('#shareProfile');
  await page.fill('#price', '250');
  await button('Update proposal').click();
  await page.getByText('Your proposal has been updated.').waitFor();
  assert.equal(bid.price, 250);
  assert.equal(bid.shareProfile, false);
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
    'GET /bids/1': ok => ok([{ ...proposal, freelancer: { name: 'Alex', email: 'hidden@example.com' }, status: hires ? 'hired' : 'pending' }]),
    'GET /gigs/1/milestones': ok => ok([]),
    'PATCH /bids/b/hire': ok => { hires++; return ok(null); },
  });
  await button('Hire').waitFor();
  assert.equal(await page.getByText('hidden@example.com').count(), 0);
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

test('Browse gigs recovers automatically after one failed module download', async t => {
  const { page } = await open(t, '/', { 'GET /gigs': ok => ok([gig]) }, false);
  let failures = 0;
  await page.route('**/GigFeed-*.js', route => {
    failures++;
    return route.abort();
  }, { times: 1 });
  await page.getByRole('link', { name: 'View all gigs' }).click();
  await page.getByRole('heading', { name: 'Browse gigs' }).waitFor();
  await page.getByRole('article').waitFor();
  assert.equal(failures, 1);
});

test('auth startup failure shows a retry and keeps the return destination', async t => {
  const { page, button } = await open(t, '/login?returnTo=%2Fgigs', {}, false);
  await page.evaluate(() => { sessionStorage.clerkFailure = '1'; });
  await page.reload();
  await page.getByRole('alert').waitFor();
  await page.evaluate(() => sessionStorage.removeItem('clerkFailure'));
  await Promise.all([page.waitForEvent('load'), button('Retry').click()]);
  await page.locator('.auth-form').filter({ hasText: 'Sign in' }).waitFor();
  assert.equal(await page.getByRole('alert').count(), 0);
  assert.equal(new URL(page.url()).searchParams.get('returnTo'), '/gigs');
});

test('repeated route failures stop after one automatic reload and offer manual retry', async t => {
  const { page, button } = await open(t, '/', {
    'GET /gigs': ok => ok([gig]),
    'GET /gigs/1': ok => ok(gig),
  }, false);
  await page.route('**/GigDetail-*.js', route => route.abort(), { times: 2 });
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
    'GET /saved-gigs': ok => ok([]),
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
  await page.getByRole('link', { name: 'Website', exact: true }).waitFor();
  assert.equal(await page.getByRole('link', { name: 'React', exact: true }).count(), 0);
  await page.getByRole('searchbox').fill('C++ & design');
  await page.getByRole('searchbox').press('Enter');
  await page.getByRole('heading', { name: 'Browse gigs' }).waitFor();
  await page.getByRole('article').waitFor();
  assert.equal(queries.at(-1), 'C++ & design');
  await page.goBack();
  await page.getByRole('link', { name: 'Website', exact: true }).click();
  await page.getByRole('heading', { name: 'Browse gigs' }).waitFor();
  await page.getByRole('article').waitFor();
  assert.equal(queries.at(-1), 'Website');
});

test('feed retains filters, order, page and title across detail, Back and refresh', async t => {
  const { page, button } = await open(t, '/gigs?q=studio', {
    'GET /gigs': ok => ok([gig], { total: 21 }),
    'GET /gigs/1': ok => ok(gig),
  }, false);
  await page.setViewportSize({width:390,height:844});
  // Two changes in one browser task must not overwrite one another.
  await button('Open').evaluate(openButton => {
    openButton.click();
    const sort = document.querySelector('select[aria-label="Sort gigs"]');
    sort.value = 'highest-budget';
    sort.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await button('Filters').click();
  await page.getByLabel('Minimum budget').fill('40');
  await page.getByLabel('From', {exact:true}).fill('2025-01-01');
  await page.getByLabel('To', {exact:true}).fill('2026-12-20');
  await page.getByLabel('Minimum budget').evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));
  assert.equal(await page.getByLabel('Minimum budget').evaluate(el => getComputedStyle(el).borderColor), 'rgb(119, 119, 125)');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await button('Apply filters').click();
  await button('Next').click();
  const url = page.url();
  assert.deepEqual(Object.fromEntries(new URL(url).searchParams), {
    q:'studio',status:'open',sort:'highest-budget',minBudget:'40',startDate:'2025-01-01',endDate:'2026-12-20',page:'2',
  });
  for (const back of ['history','link']) {
    await page.getByRole('heading',{level:2,name:gig.title}).getByRole('link').click();
    await page.getByRole('link',{name:'Sign in to message'}).waitFor();
    await page.waitForFunction(title => document.title === title, gig.title + ' | Workit');
    if (back === 'history') await page.goBack();
    else await page.locator('main').getByRole('link',{name:'Browse gigs'}).click();
    await page.getByText('Page 2 of 2').waitFor();
    assert.equal(page.url(),url);
    assert.equal(await button('Open').getAttribute('aria-pressed'),'true');
  }
  await page.reload();
  await page.getByText('Page 2 of 2').waitFor();
  await button('Filters (3)').click();
  assert.equal(await page.getByLabel('Minimum budget').inputValue(),'40');
  await button('Reset').click();
  await page.getByText('Page 1 of 2').waitFor();
});

test('guest bookmark returns to the selected result and requires explicit confirmation', async t => {
  const { page,button,calls } = await open(t, '/gigs?q=studio&status=open', {
    'GET /gigs': ok => ok([gig]),
    'GET /auth/me': ok => ok({id:'u'}),
    'GET /saved-gigs': ok => ok([]),
    'POST /saved-gigs/1': ok => ok({gigId:'1'}),
  },false);
  await button('Save gig: ' + gig.title).click();
  await page.waitForURL('**/login?*');
  assert.equal(new URL(page.url()).searchParams.get('returnTo'),'/gigs?q=studio&status=open&save=1');
  await page.evaluate(()=>localStorage.setItem('account','user'));
  await page.reload();
  await button('Save gig').waitFor();
  assert.ok(!calls.includes('POST /saved-gigs/1'));
  for (const width of [390,768,1280]) {
    await page.setViewportSize({width,height:844});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  }
  await button('Save gig').click();
  await page.getByText(/is in your saved gigs/).waitFor();
  await button('Dismiss').click();
  assert.equal(new URL(page.url()).search,'?q=studio&status=open');
  assert.equal(calls.filter(x=>x==='POST /saved-gigs/1').length,1);
});

test('empty searches and empty inventory have distinct recovery actions',async t=>{
  const {page,button}=await open(t,'/gigs?q=React',{'GET /gigs':ok=>ok([])},false);
  await page.getByText('No matches for “React”').waitFor();
  await button('Show all gigs').click();
  await page.getByText('No gigs posted yet').waitFor();
  await page.getByRole('main').getByText('Post a gig',{exact:true}).last().waitFor();
});

test('failed account loading supports retry and sign out',async t=>{
  const {page,button,calls}=await open(t,'/profile',{
    'GET /auth/me':(_,fail)=>fail(503), 'GET /gigs':ok=>ok([]),
  });
  await button('Retry').click();
  await button('Sign out').click();
  await page.getByRole('link',{name:'Sign in',exact:true}).waitFor();
  assert.equal(calls.filter(x=>x==='GET /auth/me').length,2);
});

test('conversation removal requires confirmation and uses the personal endpoint',async t=>{
  let removed = false;
  const {page,button,calls}=await open(t,'/messages',{
    'GET /messages':ok=>ok(removed ? [] : [{userId:'a',userName:'Alice'}]),
    'GET /users/a':ok=>ok({id:'a',name:'Alice'}),
    'GET /messages/a':ok=>ok([]),
    'PATCH /messages/a/hide':ok=>{ removed = true; return ok({hiddenCount:2}); },
  });
  await button('Delete conversation with Alice').click();
  await page.getByText(/Alice will keep their copy/).waitFor();
  await button('Cancel').click();
  assert.ok(!calls.includes('PATCH /messages/a/hide'));
  await button('Delete conversation with Alice').click();
  await button('Delete for me').click();
  await page.getByText('No conversations yet').waitFor();
  await page.reload();
  await page.getByText('No conversations yet').waitFor();
  assert.ok(calls.includes('PATCH /messages/a/hide'));
});

test('removing individual filters keeps the query, sort and keyboard focus', async t => {
  const { page, button } = await open(t, '/gigs?q=studio&sort=oldest&minBudget=45&endDate=2026-10-22&page=2', {
    'GET /gigs': ok => ok([gig], { total: 21 }),
  }, false);
  await page.getByText('Page 2 of 2').waitFor();
  await button('Remove Min $45').press('Enter');
  const date = page.getByRole('button', { name: /Remove To .*2026/ });
  await button('Filters (1)').waitFor();
  assert.ok(await date.evaluate(el => el === document.activeElement));
  assert.equal(new URL(page.url()).search, '?q=studio&sort=oldest&endDate=2026-10-22');
  await date.press('Enter');
  await button('Filters').waitFor();
  assert.ok(await button('Filters').evaluate(el => el === document.activeElement));
  assert.equal(new URL(page.url()).search, '?q=studio&sort=oldest');
});

test('home loads accessible placeholders then shows the first gig budget on common screens', async t => {
  const { promise, resolve } = Promise.withResolvers();
  const { page } = await open(t, '/', {
    'GET /gigs': async ok => {
      await promise;
      return ok([{ ...gig, description: 'Design a mobile React site' }, { ...gig, id: '2', title: 'W'.repeat(100) }]);
    },
  }, false);
  await page.getByRole('status').filter({ hasText: 'Loading gigs' }).waitFor();
  assert.equal(await page.locator('.gig-placeholder[aria-hidden=true]').count(), 3);
  resolve();
  await page.getByText(gig.title).waitFor();
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [[320, 740], [375, 667], [390, 844], [768, 1024], [1280, 720], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    const budget = await page.locator('.gig .money:visible').first().boundingBox();
    assert.ok(budget.y + budget.height <= height, 'First budget at ' + width);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Overflow at ' + width);
  }
});

test('auth pages keep privacy and home links and collapse introductory copy on phones', async t => {
  for (const path of ['/login', '/register']) {
    const { page } = await open(t, path, {}, false);
    await page.locator('.auth-intro .auth-summary').waitFor();
    await page.setViewportSize({ width: 320, height: 640 });
    assert.equal(await page.locator('.auth-summary').isVisible(), false);
    assert.equal(await page.locator('main').count(), 1);
    assert.equal(await page.getByRole('link', { name: 'Privacy policy' }).getAttribute('href'), '/privacy.html');
    assert.ok(await page.locator('a[href="/"]').isVisible());
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
});

const brief = {
  ...gig, title: 'Build a studio booking website', category: 'Web development',
  description: 'Our photography studio needs a responsive booking flow. Customers should be able to choose a session and reserve a time.',
  experience: 'Intermediate', timeline: '3 weeks', skills: ['React', 'Figma'],
  deliverables: 'Responsive booking page\nCalendar integration', proposalCount: 2,
  owner: { name: 'Studio North' }, clientSince: '2025-01-12', clientGigCount: 4,
};

test('publishing structured project details displays the brief and client activity', async t => {
  let posted;
  const { page, button } = await open(t, '/gigs/new', {
    'POST /gigs': (ok, fail, body) => { posted = body; return ok({ id: '1' }); },
    'GET /gigs/1': ok => ok({ ...brief, ...posted, isOwner: true }),
    'GET /bids/1': ok => ok([]),
  });
  for (const key of ['title', 'description', 'timeline', 'deliverables', 'category', 'budget']) {
    await page.fill('#' + key, String(brief[key]));
  }
  await page.fill('#skills', 'React, Figma, React');
  await page.selectOption('#experience', 'Intermediate');
  await button('Publish gig').click();
  await page.getByText('No bids yet').waitFor();
  for (const key of ['timeline', 'skills', 'deliverables', 'category', 'experience']) assert.deepEqual(posted[key], brief[key]);
  await page.getByText('Calendar integration').waitFor();
});

test('guest project overview shows genuine counts and wraps long skills', async t => {
  const { page } = await open(t, '/gigs/1', {
    'GET /gigs/1': ok => ok({ ...brief, skills: [...brief.skills, 'x'.repeat(50)] }),
  }, false);
  await page.getByText('4 gigs listed').waitFor();
  await page.getByRole('link', { name: 'How to bid' }).click();
  assert.equal(new URL(page.url()).hash, '#proposals');
  await page.evaluate(() => scrollTo(0, 0));
  await page.getByText('2 proposals').waitFor();
  await page.getByRole('link', { name: 'Sign in to bid' }).waitFor();
  for (const width of [1280, 768, 320]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
});

test('owners compare bids, inspect safe work samples and confirm the reviewed version', async t => {
  let request;
  const bids = [
    { ...proposal, price: 600, updatedAt: '2026-01-02T00:00:00.000Z',
      profilePreview: { bio: 'Frontend developer', skills: ['React', 'Figma'], portfolio: [
        { title: 'Booking app', url: 'https://example.org/project' },
        { title: 'Another app', url: 'javascript:alert(1)' },
      ] } },
    { ...proposal, id: 'c', freelancer: { name: 'Sam' }, message: 'I can deliver in two weeks.' },
  ];
  const { page, button } = await open(t, '/gigs/1', {
    'GET /gigs/1': ok => ok({ ...brief, isOwner: true }),
    'GET /bids/1': ok => ok(bids),
    'PATCH /bids/b/hire': (ok, fail, body) => { request = body; return fail(409); },
  });
  await page.getByLabel('Sort proposals').selectOption('price');
  assert.equal(await page.locator('article h3').first().innerText(), 'Sam');
  await page.getByLabel('Compare Alex').check();
  await page.getByLabel('Compare Sam').check();
  await page.getByText('Frontend developer').waitFor();
  assert.equal(await page.locator('article details a').count(), 1);
  assert.equal(await page.locator('article details a').getAttribute('href'), 'https://example.org/project');
  for (const width of [1280, 768, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.getByText('Comparing two proposals').scrollIntoViewIfNeeded();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await page.locator('article').filter({ hasText: 'Alex' }).getByRole('button', { name: 'Hire' }).click();
  await page.getByRole('dialog').getByText('$100 over budget').waitFor();
  await button('Confirm hire').click();
  await page.getByText('Could not hire freelancer').waitFor();
  assert.equal(request.expectedUpdatedAt, bids[0].updatedAt);
  await button('Show all bids').click();
  await page.getByText('Select two proposals to compare.').waitFor();
});

const overview = {
  pending: 3, bids: [{ id: '4', title: 'Travel guide', status: 'pending', updatedAt: '2026-10-02' }],
  projects: [
    { id: '1', title: 'Studio website', status: 'assigned', role: 'Client', updatedAt: '2026-10-03', milestones: [
      { title: 'Wireframes', status: 'approved', updatedAt: '2026-10-04' },
      { title: 'Booking page', status: 'submitted', dueDate: '2027-01-12', updatedAt: '2026-10-05' },
    ] },
    { id: '2', title: 'Product launch', status: 'assigned', role: 'Freelancer', updatedAt: '2026-10-01',
      milestones: [{ title: 'Brand guide', status: 'in_progress', dueDate: '2027-01-09', updatedAt: '2026-10-03' }] },
    { id: '3', title: 'Mobile app', status: 'open', role: 'Client', proposals: 2, lastProposal: '2026-10-06',
      milestones: [], updatedAt: '2026-10-02' },
  ],
};

test('dashboard combines roles, deadlines and unread work with responsive navigation', async t => {
  const { page } = await open(t, '/dashboard', {
    'GET /auth/me': ok => ok({id:'u',name:'Taylor Lee'}),
    'GET /gigs/overview': ok => ok(overview),
    'GET /messages': ok => ok([{userId:'a',userName:'Alex',unreadCount:4,lastMessageTime:'2026-10-05'}]),
    'GET /gigs/my': ok => ok([gig], {summary:{open:1,total:1,assigned:0,budget:500}}),
    'GET /bids/my': ok => ok([proposal]),
  });
  await page.getByText('Review 2 proposals').waitFor();
  assert.deepEqual(await page.locator('dd').allTextContents(), ['2','3','4']);
  await page.getByText('1 of 2 milestones approved').waitFor();
  assert.match(await page.locator('aside li').first().innerText(), /Brand guide/);
  for (const width of [1280, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    assert.equal(await page.getByRole('navigation', { name: 'Mobile' }).isVisible(), width < 1024);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'dashboard ' + width);
  }
  await page.getByRole('link',{name:'Active projects'}).click();
  await page.waitForFunction(() => document.activeElement.id === 'active');
  assert.ok(await page.locator('#active').evaluate(el => el.getBoundingClientRect().top < innerHeight - 68));
  const nav = page.getByRole('navigation', {name:'Dashboard'});
  await nav.getByText('Your gigs').click();
  await page.getByText('View bids').waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await nav.getByText('Your bids').click();
  await page.getByText('Withdraw bid').waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.getByRole('navigation', {name:'Mobile'}).getByText('Work').click();
  await page.getByText('Review 2 proposals').waitFor();
});

test('message drafts and project context survive reload and connection interruptions', async t => {
  let sent;
  const {page,button} = await open(t, '/messages?user=a&gig=1', {
    'GET /messages': ok => ok([{userId:'a',userName:'Alex'},{userId:'b',userName:'Taylor'}]),
    'GET /messages/a': ok => ok([]),
    'GET /users/a': ok => ok({ id:'a',name:'Alex' }),
    'GET /gigs/1': ok => ok(gig),
    'POST /messages': (ok,fail,body) => { sent = body; return ok({...body,senderId:'u',id:'msg',createdAt:new Date()}); },
  });
  await page.setViewportSize({width:390,height:844});
  const field = page.getByRole('textbox',{name:'Message',exact:true});
  await field.fill('Here are the first sketches');
  await field.press('Shift+Enter');
  await field.pressSequentially('Any feedback?');
  await page.reload();
  await page.getByRole('link',{name:gig.title}).waitFor();
  await field.waitFor();
  assert.equal(await field.inputValue(), 'Here are the first sketches\nAny feedback?');
  await page.evaluate(() => window.socket.emit('disconnect'));
  await page.getByText(/Live updates paused/).waitFor();
  await page.evaluate(() => window.socket.emit('connect'));
  await page.getByText(/Live updates paused/).waitFor({state:'hidden'});
  await button('Send').click();
  await page.getByText(/· Sent/).waitFor();
  assert.equal(sent.gigId, '1');
  assert.equal(await field.inputValue(), '');
  await button('Back to conversations').click();
  await page.getByLabel('Find conversation').fill('Tay');
  assert.equal(await button('Alex').count(),0);
  await button('Taylor').waitFor();
});

test('gig and proposal drafts survive navigation without storing private contact fields', async t => {
  const {page,button} = await open(t, '/gigs/new', {
    'GET /gigs': ok => ok([gig]), 'GET /gigs/1': ok => ok(gig),
    'GET /saved-gigs': ok => ok([]), 'GET /bids/my/1': (ok,fail) => fail(404),
  });
  await page.fill('#title','New website');
  await page.fill('#skills','React, CSS');
  await button('Close').click();
  await page.getByRole('link',{name:gig.title}).waitFor();
  await page.goBack();
  assert.equal(await page.inputValue('#title'),'New website');
  assert.equal(await page.inputValue('#skills'),'React, CSS');
  await button('Discard draft').click();
  await page.getByRole('link',{name:gig.title}).click();
  await page.fill('#message', 'I can start tomorrow');
  await page.fill('#contactEmail','private@example.com');
  await page.reload();
  assert.equal(await page.inputValue('#message'),'I can start tomorrow');
  assert.equal(await page.inputValue('#contactEmail'),'');
  assert.ok(!await page.evaluate(()=>JSON.stringify(sessionStorage).includes('private@example.com')));
  await button('Discard draft').click();
  assert.equal(await page.inputValue('#message'),'');
});

test('client milestone drafts, recovery, creation and approval work on narrow screens', async t => {
  const items = [{_id:'m',title:'Layout review',status:'submitted',amount:120,dueDate:'2027-01-01'}];
  let failed = false;
  const {page,button} = await open(t, '/gigs/1', {
    'GET /gigs/1': ok => ok({...gig,isOwner:true,status:'assigned'}),
    'GET /bids/1': ok => ok([{...proposal,status:'hired'}]),
    'GET /gigs/1/milestones': (ok,fail) => {
      if (failed) return ok(items);
      failed = true;
      return fail(500);
    },
    'POST /gigs/1/milestones': (ok,fail,body) => {
      items.push({...body,_id:'new',status:'planned'});
      return ok(items.at(-1));
    },
    'PATCH /milestones/m': (ok,fail,body) => {
      items[0].status = body.status;
      return ok(items[0]);
    },
  });
  await page.setViewportSize({width:320,height:780});
  await button('Retry').click();
  await page.getByText('Plan a milestone').click();
  await page.getByLabel('Milestone title').pressSequentially('Final files');
  await page.getByLabel('Amount (USD)').fill('50');
  await page.reload();
  assert.equal(await page.getByLabel('Milestone title').inputValue(),'Final files');
  await button('Add milestone').click();
  await page.getByText('0 of 2 approved').waitFor();
  await button('Approve').click();
  await page.getByText('1 of 2 approved').waitFor();
  assert.equal(items[0].status,'approved');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
});

test('a new account can recover a dashboard failure and start a project', async t => {
  let retry = false;
  const {page,button} = await open(t, '/dashboard', {
    'GET /gigs/overview': (ok,fail) => {
      if (retry) return ok({projects:[],bids:[],pending:0});
      retry = true;
      return fail(500);
    },
    'GET /messages': ok => ok([]),
  });
  await button('Retry').click();
  await page.getByText('Start your first project').waitFor();
  await page.locator('main').getByRole('link',{name:'Post a gig'}).click();
  await page.locator('#title').waitFor();
});

test('keyboard navigation reaches content, menus, dialogs and bookmarks with reduced motion', async t => {
  const { page, button } = await open(t, '/gigs', {
    'GET /gigs': ok => ok([gig]),
    'GET /saved-gigs': ok => ok([]),
    'POST /saved-gigs/1': ok => ok({gigId:'1'}),
  });
  const key = value => page.keyboard.press(value);
  const focused = locator => locator.evaluate(el => el === document.activeElement);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await button('Filters').waitFor();
  await key('Tab');
  await key('Enter');
  assert.ok(await focused(page.locator('main')));
  await key('Tab');
  assert.ok(await focused(page.getByRole('searchbox')));
  await key('Tab');
  assert.ok(await focused(button('Filters')));
  await key('Space');
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  assert.equal(await dialog.evaluate(el => getComputedStyle(el).animationName), 'none');
  await key('Escape');
  await dialog.waitFor({state:'hidden'});
  assert.ok(await focused(button('Filters')));
  const bookmark = button('Save gig: Studio website');
  await bookmark.press('Space');
  await page.locator('.bookmark[aria-pressed=true]').waitFor();
  assert.equal(await bookmark.locator('svg').evaluate(el => getComputedStyle(el).animationName), 'none');
  await button('Search workspace').press('Enter');
  await dialog.waitFor();
  assert.ok(await focused(page.locator('#workspace')));
  await key('Escape');
  await dialog.waitFor({state:'hidden'});
  assert.ok(await focused(button('Search workspace')));
  await page.setViewportSize({width:390,height:844});
  await button('Toggle menu').press('Enter');
  await page.waitForFunction(() => document.activeElement === document.querySelector('#nav-links a'));
  await key('Escape');
  assert.ok(await focused(button('Toggle menu')));
  await button('Notifications').press('Enter');
  await key('Escape');
  assert.equal(await button('Notifications').getAttribute('aria-expanded'),'false');
});

test('filter dialog stays usable on compact phones and tablets in both orientations', async t => {
  const {page,button} = await open(t,'/gigs',{'GET /gigs':ok=>ok([gig])},false);
  for (const [width,height] of [[320,568],[844,390],[768,1024],[1024,768]]) {
    await page.setViewportSize({width,height});
    await button('Filters').click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    assert.ok(await dialog.evaluate(el=>el.scrollWidth <= el.clientWidth), 'dialog width ' + width);
    await button('Apply filters').press('Enter');
    await dialog.waitFor({state:'hidden'});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
});

test('landscape notifications scroll and restore keyboard focus after removal and clearing', async t => {
  const {page,button} = await open(t,'/gigs', {
    'GET /gigs': ok => ok([]), 'GET /saved-gigs': ok => ok([]),
  });
  await page.setViewportSize({width:844,height:390});
  await page.evaluate(() => localStorage.setItem('workit_notifications:user', JSON.stringify(
    Array.from({length:12}, (_,i) => ({id:String(i), title:'Bid '+i, message:'Proposal received', timestamp:new Date()}))
  )));
  await page.reload();
  const bell = button('Notifications');
  await button('Notifications, 12 unread').press('Enter');
  await button('Mark all read').press('Enter');
  assert.ok(await bell.evaluate(el => el === document.activeElement));
  const last = button('Delete notification: Bid 11');
  await last.focus();
  await page.waitForFunction(() => document.querySelector('.notifications')?.scrollTop > 0);
  assert.ok(await last.evaluate(el => el.getBoundingClientRect().bottom <= innerHeight - 68));
  await page.keyboard.press('Enter');
  assert.ok(await bell.evaluate(el => el === document.activeElement));
  await button('Clear all').press('Enter');
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button',{name:'Clear all'}).click();
  await page.waitForFunction(() => document.activeElement.getAttribute('aria-label') === 'Notifications');
  assert.equal(await bell.getAttribute('aria-expanded'),'false');
});

test('text cards render without photos, the shelf scrolls and hiring shortcuts prefill a brief', async t => {
  const {page,button} = await open(t, '/', {
    'GET /gigs': ok => ok(Array.from({ length: 8 }, (_,i) => ({ ...gig, id: String(i), title: 'Website ' + i }))),
  });
  await page.setViewportSize({width:1280,height:800});
  await page.locator('.poster').first().waitFor();
  assert.equal(await page.locator('main img').count(),0);
  assert.equal(await page.locator('.poster .money').first().textContent(),'$500');
  await button('Next Latest gigs').click();
  await page.waitForFunction(() => document.querySelector('.rail').scrollLeft > 100);
  await page.getByRole('link',{ name:'Post a gig in Design',exact:true }).click();
  assert.equal(await page.inputValue('#category'),'Design');
});

test('one live gig stays separate from the hiring shortcuts at each width', async t => {
  const {page} = await open(t, '/', { 'GET /gigs': ok => ok([gig]) },false);
  await page.locator('.poster').waitFor();
  for (const width of [320,390,768,1280]) {
    await page.setViewportSize({ width,height:844 });
    assert.equal(await page.getByRole('article').count(),1);
    assert.ok(await page.locator('.poster .money').isVisible());
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
});

test('homepage cards fan out, settle and respect reduced motion', async t => {
  const { page } = await open(t, '/', {
    'GET /gigs': ok => ok([1,2,3].map(id => ({ ...gig, id: String(id) }))),
  }, false);
  await page.setViewportSize({ width: 1280, height: 800 });
  const first = page.locator('.rail .poster').first();
  await first.waitFor();
  const positions = await first.evaluate(async card => {
    const animation = card.getAnimations().find(a => a.animationName === 'deal');
    animation.pause();
    animation.currentTime = 0;
    const start = card.getBoundingClientRect().x;
    animation.finish();
    return [start, card.getBoundingClientRect().x];
  });
  assert.ok(positions[0] > positions[1] + 100);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await first.evaluate(card => getComputedStyle(card).animationName), 'none');
});
