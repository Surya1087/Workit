const test = require('node:test');
const assert = require('node:assert/strict');
const { Types } = require('mongoose');
const { Message, Gig, Bid } = require('../src/models');
const { getBidsForGig } = require('../src/controllers/bid.controller');
const { deleteConversation, getConversation, getConversations, markAsRead } = require('../src/controllers/message.controller');

const response = { status(code) { assert.equal(code, 200); return this; }, json(body) { return body; } };

test('only explicitly shared contact info is returned to a gig owner', async t => {
  const ownerId = new Types.ObjectId();
  t.mock.method(Gig, 'findById', async () => ({ ownerId }));
  t.mock.method(Bid, 'find', () => ({
    populate(field, select) { assert.equal(select, 'name'); return this; },
    sort() { return this; },
    lean: async () => ['', 'shared@example.com'].map(contactEmail => ({
      contactEmail, freelancerId: { name: 'Alex', email: 'private@example.com' },
    })),
  }));
  const { data } = await getBidsForGig({ user: { _id: ownerId }, params: { gigId: 'g' } }, response);
  assert.deepEqual(data.map(bid => bid.contactEmail), ['', 'shared@example.com']);
  assert.ok(data.every(bid => !('email' in bid.freelancer)));
});

test('conversation removal scopes both directions to the caller and filters history, inbox and read receipts', async t => {
  const a = new Types.ObjectId(), b = new Types.ObjectId();
  const request = (me, other) => ({ user: { _id: me }, query: {},
    params: { userId: String(other), conversationUserId: String(other) } });
  const updates = t.mock.method(Message, 'updateMany', async () => ({ modifiedCount: 2 }));
  const { data } = await deleteConversation(request(a,b), response);
  assert.equal(data.hiddenCount, 2);
  assert.deepEqual(updates.mock.calls[0].arguments, [
    { $or: [{senderId:a, receiverId:String(b)}, {senderId:String(b), receiverId:a}] },
    { $addToSet: { hiddenFor: a } },
  ]);
  const find = t.mock.method(Message, 'find', () => ({
    populate() { return this; }, sort() { return this; }, limit() { return this; },
    skip() { return this; }, lean: async () => [],
  }));
  const aggregate = t.mock.method(Message, 'aggregate', async () => []);
  for (const [me, other] of [[a,b],[b,a]]) {
    await getConversation(request(me,other), response);
    await getConversations(request(me,other), response);
    await markAsRead(request(me,other), response);
    assert.deepEqual(find.mock.calls.at(-1).arguments[0].hiddenFor, { $ne: me });
    assert.deepEqual(aggregate.mock.calls.at(-1).arguments[0][0].$match.hiddenFor, { $ne: me });
    for (const call of updates.mock.calls.slice(-2)) assert.deepEqual(call.arguments[0].hiddenFor, { $ne: me });
  }
});
