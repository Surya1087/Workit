const test = require('node:test');
const assert = require('node:assert/strict');
const provision = require('../src/middleware/provision');
const env = { CLERK_SECRET_KEY: 'sk_live_mock', CLERK_LEGACY_IDS: 'user_old' };
const profile = { id: 'user_new', primaryEmailAddressId: 'primary', emailAddresses: [
  { id: 'primary', emailAddress: 'Test@example.com', verification: { status: 'verified' } },
] };

test('requires a verified primary address', async () => {
  assert.equal(await provision({}, { ...profile, primaryEmailAddressId: 'missing' }, env), null);
  assert.equal(await provision({}, { ...profile, emailAddresses: [{ id: 'primary', emailAddress: 'test@example.com' }] }, env), null);
});
test('atomically reuses a matching approved development profile', async () => {
  const model = { findOneAndUpdate(filter, update) {
    assert.deepEqual(filter, { email: 'test@example.com', clerkUserId: { $in: ['user_old'] } });
    assert.deepEqual(update, { $set: { clerkUserId: 'user_new' } });
    return { id: 'preserved' };
  } };
  assert.equal((await provision(model, profile, env)).id, 'preserved');
});
test('duplicate email never grants access to a different identity', async () => {
  const model = { create: async () => { throw Object.assign(new Error(), {code:11000}); },
    findOne(filter) { assert.deepEqual(filter, { clerkUserId: 'user_new' }); return null; } };
  assert.equal(await provision(model, profile, { ...env, CLERK_SECRET_KEY: 'sk_test_mock' }), null);
});
