const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { Gig, Bid } = require('../src/models');
const { updateBid, getBidsForGig } = require('../src/controllers/bid.controller');
const { createGig, getGigById } = require('../src/controllers/gig.controller');
const { hireBid } = require('../src/controllers/hire.controller');

function response(code) {
  return { status(actual) { assert.equal(actual, code); return this; }, json(body) { return body; } };
}

test('project details validate and public activity excludes bidder identity', async t => {
  const ownerId = new mongoose.Types.ObjectId();
  const body = { title: 'Booking flow', budget: 400, description: 'Create a calendar', skills: [' React ', 'React'],
    category: 'Web', experience: 'Expert', timeline: 'Two weeks', deliverables: 'Calendar' };
  const req = { user: { _id: ownerId }, body };
  let saved;
  t.mock.method(Gig, 'create', async input => {
    const gig = new Gig(input);
    await gig.validate();
    saved = { ...gig.toObject(), ownerId: { _id: ownerId, name: 'Client', createdAt: new Date() } };
    return { ...saved, populate: async () => {} };
  });
  await createGig(req, response(201));
  t.mock.method(Gig, 'findById', () => ({ populate() { return this; }, lean: async () => saved }));
  t.mock.method(Gig, 'countDocuments', async query => { assert.equal(query.ownerId, ownerId); return 3; });
  t.mock.method(Bid, 'countDocuments', async query => { assert.equal(query.gigId, saved._id); return 7; });
  const { data } = await getGigById({ params: { id: saved._id } }, response(200));
  assert.deepEqual(data.skills, ['React']);
  for (const key of ['timeline','experience','deliverables','category']) assert.equal(data[key], body[key]);
  assert.equal(data.proposalCount, 7);
  assert.equal(data.clientGigCount, 3);
  assert.equal(data.clientSince, saved.ownerId.createdAt);
  assert.ok(!('highestBidder' in data));
  await createGig({ ...req, body: { ...body, skills: [{}] } }, response(400));
  await assert.rejects(new Gig({ ...body, ownerId, skills: ['x'.repeat(51)] }).validate());
});

test('only the owner gets an opted-in snapshot, and removal clears it', async t => {
  const user = { _id: new mongoose.Types.ObjectId(), email: 'private@example.com', bio: 'About me',
    skills: ['React'], portfolio: [{ title: 'App', url: 'https://example.org', private: true }] };
  const bid = new Bid({ freelancerId: user._id, gigId: new mongoose.Types.ObjectId(), price: 400, message: 'My proposal' });
  bid.save = async () => bid.validate();
  bid.populate = async () => {};
  const req = { params: { gigId: bid.gigId, bidId: bid._id }, user, body: {} };
  t.mock.method(Bid, 'findById', async () => bid);
  t.mock.method(Gig, 'findById', async () => ({ ownerId: 'client' }));
  t.mock.method(Bid, 'find', () => ({ populate() { return this; }, sort() { return this; },
    lean: async () => [{ ...bid.toObject(), freelancerId: user }] }));
  const owner = async () => (await getBidsForGig({ ...req, user: { _id: 'client' } }, response(200))).data[0];
  assert.equal((await owner()).profilePreview, undefined);
  req.body.shareProfile = true;
  await updateBid(req, response(200));
  user.bio = 'An unrelated later change';
  const entry = await owner();
  assert.equal(entry.profilePreview.bio, 'About me');
  assert.equal(entry.profilePreview.portfolio[0].title, 'App');
  assert.ok(!JSON.stringify(entry).includes('private'));
  await getBidsForGig(req, response(403));
  req.body.shareProfile = false;
  await updateBid(req, response(200));
  assert.equal((await owner()).profilePreview, undefined);
});

test('a proposal edited after review stops hiring before any write', async t => {
  let aborted = false;
  t.mock.method(mongoose, 'startSession', async () => ({
    startTransaction() {}, abortTransaction() { aborted = true; }, endSession() {},
  }));
  t.mock.method(Bid, 'findById', () => ({ session: async () => ({ status: 'pending', updatedAt: new Date(2000) }) }));
  t.mock.method(Gig, 'findById', () => ({ session: async () => ({ status: 'open', ownerId: 'owner' }) }));
  const result = await hireBid({ params: { bidId: 'b' }, user: { _id: 'owner' },
    body: { expectedUpdatedAt: new Date(1000).toISOString() } }, response(409));
  assert.match(result.error, /changed/);
  assert.ok(aborted);
});
