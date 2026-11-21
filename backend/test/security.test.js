// These tests need no database: every request is rejected before any query runs.
process.env.DB_HOST ||= '127.0.0.1';
process.env.DB_USER ||= 'test';
process.env.DB_PASSWORD ||= 'test';
process.env.DB_NAME ||= 'autimate_test';
process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters-long';

const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../server');
const pool = require('../config/database');
const { signToken } = require('../middleware/auth');

after(() => pool.end());

const PROTECTED = [
  ['get', '/api/children'],
  ['get', '/api/children/1/sessions'],
  ['get', '/api/children/1/comments'],
  ['get', '/api/children/1/insights'],
  ['post', '/api/sessions'],
  ['get', '/api/appointments'],
  ['get', '/api/therapists'],
  ['get', '/api/users/me'],
];

for (const [method, path] of PROTECTED) {
  test(`${method.toUpperCase()} ${path} without a token → 401`, async () => {
    const res = await request(app)[method](path);
    assert.equal(res.status, 401);
  });
}

test('a token signed with another secret is rejected', async () => {
  const forged = jwt.sign({ id: 1, role: 'therapist' }, 'some-other-secret-that-is-also-long-enough');
  const res = await request(app).get('/api/children').set('Authorization', `Bearer ${forged}`);
  assert.equal(res.status, 401);
});

test('a token with an unknown role is rejected', async () => {
  const token = jwt.sign({ id: 1, role: 'admin' }, process.env.JWT_SECRET);
  const res = await request(app).get('/api/children').set('Authorization', `Bearer ${token}`);
  assert.equal(res.status, 401);
});

test('a parent cannot post therapist comments', async () => {
  const res = await request(app)
    .post('/api/children/1/comments')
    .set('Authorization', `Bearer ${signToken(1, 'parent')}`)
    .send({ comment: 'hello' });
  assert.equal(res.status, 403);
});

test('a parent cannot approve AI insights', async () => {
  const res = await request(app)
    .post('/api/children/1/insights/approve')
    .set('Authorization', `Bearer ${signToken(1, 'parent')}`)
    .send({ language: 'en' });
  assert.equal(res.status, 403);
});

test('a therapist cannot record game sessions or book appointments', async () => {
  const auth = `Bearer ${signToken(1, 'therapist')}`;
  assert.equal((await request(app).post('/api/sessions').set('Authorization', auth).send({})).status, 403);
  assert.equal((await request(app).post('/api/appointments').set('Authorization', auth).send({})).status, 403);
});

test('signup validates input before touching the database', async () => {
  const short = await request(app).post('/api/auth/signup').send({ name: 'A', email: 'a@b.co', password: '123' });
  assert.equal(short.status, 400);
  assert.match(short.body.message, /at least 8/);

  const badEmail = await request(app).post('/api/auth/signup').send({ name: 'A', email: 'nope', password: '12345678' });
  assert.equal(badEmail.status, 400);
});

test('malformed JSON gets a clean 400, not a stack trace', async () => {
  const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":');
  assert.equal(res.status, 400);
  assert.equal(res.body.message, 'Invalid JSON body');
});
