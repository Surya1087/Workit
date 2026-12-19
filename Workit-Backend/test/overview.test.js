const test = require('node:test');
const assert = require('node:assert/strict');
const { Gig, Bid, Milestone } = require('../src/models');
const overview = require('../src/controllers/overview.controller');

function query(rows) {
  return {
    select() { return this; }, sort() { return this; }, populate() { return this; },
    limit() { return this; }, lean: async () => rows,
  };
}

test('overview scopes work to the account and proposal counts to owner projects', async t => {
  const projects = t.mock.method(Gig, 'find', () => query([
    { _id:'a', title:'My job', ownerId:'u', status:'open' },
    { _id:'b', title:'My assignment', ownerId:'v', status:'assigned' },
  ]));
  const count = t.mock.method(Bid, 'countDocuments', async () => 3);
  const bids = t.mock.method(Bid, 'find', () => query([
    {gigId:null}, {gigId:{_id:'b',title:'My assignment'},status:'hired',contactEmail:'private'},
  ]));
  const received = t.mock.method(Bid, 'aggregate', async () => [{_id:'a',total:4}]);
  const milestones = t.mock.method(Milestone,'find', () => query([{gigId:'b',title:'Launch'}]));
  const {data} = await overview({user:{_id:'u'}},{json: body => body});
  assert.deepEqual(projects.mock.calls[0].arguments[0].$or,[{ownerId:'u'},{hiredFreelancerId:'u'}]);
  assert.deepEqual(count.mock.calls[0].arguments[0],{freelancerId:'u',status:'pending'});
  assert.deepEqual(bids.mock.calls[0].arguments[0],{freelancerId:'u'});
  assert.deepEqual(received.mock.calls[0].arguments[0][0].$match,{gigId:{$in:['a']},status:'pending'});
  assert.deepEqual(milestones.mock.calls[0].arguments[0],{gigId:{$in:['b']},$or:[{clientId:'u'},{freelancerId:'u'}]});
  assert.equal(data.pending,3);
  assert.equal(data.projects[0].proposals,4);
  assert.equal(data.projects[1].role,'Freelancer');
  assert.equal(data.projects[1].milestones[0].title,'Launch');
  assert.equal(data.bids.length,1);
  assert.ok(!JSON.stringify(data).includes('private'));
});
