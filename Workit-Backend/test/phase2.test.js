const test = require('node:test');
const assert = require('node:assert/strict');
const gigQuery = require('../src/utils/gigQuery');
const { Bid } = require('../src/models');
const { updateBid } = require('../src/controllers/bid.controller');

test('search treats punctuation literally and applies ranges before paging', () => {
  const { query, sort, limit, skip } = gigQuery({
    search: '  C++ [app] ', minBudget: '0', maxBudget: '200.50',
    startDate: '2026-02-27', endDate: '2026-02-28', status: 'all',
    sort: 'highest-budget', limit: '10', skip: '20',
  });
  assert.equal(query.status, undefined);
  assert.deepEqual(query.budget, { $gte: 0, $lte: 200.5 });
  assert.equal(query.createdAt.$gte.toISOString(), '2026-02-27T00:00:00.000Z');
  assert.equal(query.createdAt.$lt.toISOString(), '2026-03-01T00:00:00.000Z');
  for (const pattern of [query.$or[0].title, query.$or[1].description]) {
    const regex = new RegExp(pattern.$regex, pattern.$options);
    assert.match('Build a c++ [app]', regex);
    assert.doesNotMatch('C app', regex);
  }
  assert.deepEqual([sort, limit, skip], [{ budget: -1, _id: -1 }, 10, 20]);
});

test('default query and ordering are deterministic', () => {
  assert.deepEqual(gigQuery({}), {
    query: { status: 'open' }, sort: { createdAt: -1, _id: -1 }, limit: 20, skip: 0,
  });
  assert.deepEqual(gigQuery({}, 'all').query, {});
});

test('rejects inverted ranges, invalid dates, unsupported sorts and invalid page sizes', () => {
  for (const params of [
    { minBudget: '45', maxBudget: '30' }, { startDate: '2026-02-29' },
    { startDate: '2026-03-12', endDate: '2026-03-11' }, { status: 'unknown' },
    { sort: 'other' }, { skip: '-1' }, { limit: '0' }, { limit: '101' },
  ]) assert.throws(() => gigQuery(params));
});

test('editing a proposal updates supplied contact fields, allows clearing and preserves omitted fields', async t => {
  const bid = new Bid({
    freelancerId: '000000000000000000000001', gigId: '000000000000000000000002',
    price: 10, message: 'Original proposal', contactPhone: '123', contactName: 'AJ',
  });
  t.mock.method(Bid, 'findById', async () => bid);
  t.mock.method(bid, 'save', async () => bid.validate());
  t.mock.method(bid, 'populate', async () => bid);
  const req = {
    user: { _id: bid.freelancerId }, params: { bidId: bid.id },
    body: { contactEmail: ' Alex@Example.com ', contactPhone: '' },
  };
  const res = { status(code) { assert.equal(code, 200); return this; }, json(value) { return value; } };
  const { data } = await updateBid(req, res);
  assert.equal(data.contactEmail, 'alex@example.com');
  assert.equal(data.contactPhone, '');
  assert.equal(data.contactName, 'AJ');
  assert.equal(bid.save.mock.callCount(), 1);
});

test('saved gigs are filtered before sorting and pagination', () => {
  const ids = ['0123456789abcdef01234567', 'fedcba987654321001234567'];
  const { query } = gigQuery({ status: 'all', ids: ids.join(','), minBudget: '50' });
  assert.deepEqual(query, { _id: { $in: ids }, budget: { $gte: 50 } });
  assert.deepEqual(gigQuery({ ids: '' }).query._id, { $in: [] });
  assert.throws(() => gigQuery({ ids: 'invalid' }));
});
