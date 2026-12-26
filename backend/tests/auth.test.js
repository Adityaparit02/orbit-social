import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createUser, startTestApp } from './helpers.js';

let api;
let stop;
before(async () => ({ api, stop } = await startTestApp()));
after(() => stop());

test('signup returns a token and never the password', async () => {
  const res = await api
    .post('/api/auth/signup')
    .send({ username: 'asha', email: 'Asha@Example.com', password: 'password123' });
  assert.equal(res.status, 201);
  assert.ok(res.body.token);
  assert.equal(res.body.user.email, 'asha@example.com');
  assert.ok(!JSON.stringify(res.body).toLowerCase().includes('hash'));
});

test('duplicate email and username (in any letter case) are refused', async () => {
  const email = await api
    .post('/api/auth/signup')
    .send({ username: 'other', email: 'asha@example.com', password: 'password123' });
  assert.equal(email.status, 409);
  assert.ok(email.body.fields.email);

  const username = await api
    .post('/api/auth/signup')
    .send({ username: 'ASHA', email: 'new@example.com', password: 'password123' });
  assert.equal(username.status, 409);
  assert.ok(username.body.fields.username);
});

test('signup reports every invalid field', async () => {
  const res = await api.post('/api/auth/signup').send({ username: 'a!', email: 'nope', password: 'x' });
  assert.equal(res.status, 400);
  assert.deepEqual(Object.keys(res.body.fields).sort(), ['email', 'password', 'username']);
});

test('login works, and does not reveal whether an email exists', async () => {
  const good = await api
    .post('/api/auth/login')
    .send({ email: 'ASHA@example.com', password: 'password123' });
  assert.equal(good.status, 200);

  const wrong = await api
    .post('/api/auth/login')
    .send({ email: 'asha@example.com', password: 'wrong-pass' });
  const unknown = await api
    .post('/api/auth/login')
    .send({ email: 'ghost@example.com', password: 'wrong-pass' });
  assert.equal(wrong.status, 401);
  assert.deepEqual(wrong.body, unknown.body);
});

test('login rejects a NoSQL injection attempt', async () => {
  const res = await api
    .post('/api/auth/login')
    .send({ email: { $gt: '' }, password: { $gt: '' } });
  assert.equal(res.status, 400);
});

test('/me needs a valid token', async () => {
  const ravi = await createUser(api, 'ravi');
  assert.equal((await api.get('/api/auth/me').set(ravi.auth)).body.user.username, 'ravi');
  assert.equal((await api.get('/api/auth/me')).status, 401);
  const forged = await api.get('/api/auth/me').set('Authorization', 'Bearer not.a.token');
  assert.equal(forged.status, 401);
});
