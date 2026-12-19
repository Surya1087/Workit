const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createApp } = require('../src/app');

const app = createApp();

test('GET /health returns a live response', async () => {
  const response = await request(app).get('/health');

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.message, 'Server is running');
});

test('GET /health/ready reports unavailable database when not connected', async () => {
  const response = await request(app).get('/health/ready');

  assert.equal(response.statusCode, 503);
  assert.equal(response.body.success, false);
  assert.equal(response.body.database, 'disconnected');
});

test('unknown API routes return a JSON 404 response', async () => {
  const response = await request(app).get('/api/does-not-exist');

  assert.equal(response.statusCode, 404);
  assert.equal(response.body.success, false);
  assert.equal(response.body.error, 'Endpoint not found');
});

test('the dashboard overview requires authentication', async () => {
  const response = await request(app).get('/api/gigs/overview');
  assert.equal(response.statusCode, 401);
});
