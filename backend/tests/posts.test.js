import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import mongoose from 'mongoose';
import { createUser, PNG, startTestApp } from './helpers.js';

let api;
let stop;
let asha;
let ravi;

before(async () => {
  ({ api, stop } = await startTestApp());
  asha = await createUser(api, 'asha');
  ravi = await createUser(api, 'ravi');
});
after(() => stop());
beforeEach(() => mongoose.connection.collection('posts').deleteMany({}));

const createPost = async (user, text) =>
  (await api.post('/api/posts').set(user.auth).field('text', text)).body.post;

test('a post can have text, an image, or both, but not neither', async () => {
  const send = () => api.post('/api/posts').set(asha.auth);
  assert.equal((await send().field('text', 'Hello')).status, 201);
  assert.equal((await send().attach('image', PNG, 'dot.png')).status, 201);
  assert.equal((await send().field('text', 'Both').attach('image', PNG, 'dot.png')).status, 201);
  assert.equal((await send().field('text', '   ')).status, 400);
});

test('posting needs a login, reading does not', async () => {
  assert.equal((await api.post('/api/posts').field('text', 'Hi')).status, 401);
  await createPost(asha, 'Public');
  const feed = await api.get('/api/posts');
  assert.equal(feed.status, 200);
  assert.equal(feed.body.posts[0].author.username, 'asha');
});

test('the image is stored and served, and a disguised file is refused', async () => {
  const { body } = await api.post('/api/posts').set(asha.auth).attach('image', PNG, 'dot.png');
  assert.deepEqual([body.post.image.width, body.post.image.height], [1, 1]);
  const image = await api.get(body.post.image.url);
  assert.equal(image.headers['content-type'], 'image/png');
  assert.deepEqual(image.body, PNG);

  const fake = await api
    .post('/api/posts')
    .set(asha.auth)
    .attach('image', Buffer.from('<script>alert(1)</script>'), 'photo.png');
  assert.equal(fake.status, 400);
});

test('an image over 2 MB is refused', async () => {
  const big = Buffer.concat([PNG, Buffer.alloc(2 * 1024 * 1024)]);
  const res = await api.post('/api/posts').set(asha.auth).attach('image', big, 'big.png');
  assert.equal(res.status, 413);
});

test('liking twice counts once, and the username is saved', async () => {
  const post = await createPost(asha, 'Like me');
  await api.put(`/api/posts/${post.id}/like`).set(ravi.auth);
  const again = await api.put(`/api/posts/${post.id}/like`).set(ravi.auth);
  assert.deepEqual(again.body, { likedByMe: true, likesCount: 1, likedBy: ['ravi'] });

  const likes = await api.get(`/api/posts/${post.id}/likes`);
  assert.deepEqual(likes.body.users.map((user) => user.username), ['ravi']);

  const removed = await api.delete(`/api/posts/${post.id}/like`).set(ravi.auth);
  assert.deepEqual(removed.body, { likedByMe: false, likesCount: 0, likedBy: [] });
});

test('simultaneous likes are not lost or double counted', async () => {
  const post = await createPost(asha, 'Race');
  await Promise.all(
    [asha, ravi, asha, ravi, asha].map((user) =>
      api.put(`/api/posts/${post.id}/like`).set(user.auth),
    ),
  );
  const { likesCount } = (await api.get('/api/posts')).body.posts[0];
  assert.equal(likesCount, 2);
});

test('likedByMe depends on who is looking', async () => {
  const post = await createPost(asha, 'Mine');
  await api.put(`/api/posts/${post.id}/like`).set(ravi.auth);
  const seenBy = async (user) =>
    (await api.get('/api/posts').set(user?.auth ?? {})).body.posts[0].likedByMe;
  assert.equal(await seenBy(ravi), true);
  assert.equal(await seenBy(asha), false);
  assert.equal(await seenBy(null), false);
});

test('comments save the username, load in pages, and only the writer can delete', async () => {
  const post = await createPost(asha, 'Discuss');
  const url = `/api/posts/${post.id}/comments`;
  let last;
  for (let i = 1; i <= 12; i += 1) {
    last = (await api.post(url).set(ravi.auth).send({ text: `Comment ${i}` })).body;
  }
  assert.equal(last.commentsCount, 12);
  assert.equal(last.comment.user.username, 'ravi');

  const recent = (await api.get(url)).body;
  assert.equal(recent.comments.length, 10);
  assert.equal(recent.hasMore, true);
  const older = (await api.get(url).query({ before: recent.comments[0].id })).body;
  assert.deepEqual(older.comments.map((c) => c.text), ['Comment 1', 'Comment 2']);
  assert.equal(older.hasMore, false);

  assert.equal((await api.delete(`${url}/${last.comment.id}`).set(asha.auth)).status, 404);
  const removed = await api.delete(`${url}/${last.comment.id}`).set(ravi.auth);
  assert.equal(removed.body.commentsCount, 11);
  assert.equal((await api.post(url).set(ravi.auth).send({ text: '  ' })).status, 400);
});

test('the feed pages through every post once, even when new posts arrive', async () => {
  for (let i = 1; i <= 7; i += 1) await createPost(asha, `Post ${i}`);
  const first = (await api.get('/api/posts').query({ limit: 3 })).body;
  await createPost(ravi, 'Published while scrolling');

  const seen = first.posts.map((post) => post.text);
  let cursor = first.nextCursor;
  while (cursor) {
    const page = (await api.get('/api/posts').query({ limit: 3, cursor })).body;
    seen.push(...page.posts.map((post) => post.text));
    cursor = page.nextCursor;
  }
  assert.deepEqual(seen, [7, 6, 5, 4, 3, 2, 1].map((n) => `Post ${n}`));
  assert.equal((await api.get('/api/posts').query({ cursor: 'junk' })).status, 400);
});

test('most liked and most commented orders page correctly through ties', async () => {
  const posts = [];
  for (let i = 0; i < 5; i += 1) posts.push(await createPost(asha, `P${i}`));
  await api.put(`/api/posts/${posts[1].id}/like`).set(asha.auth);
  await api.put(`/api/posts/${posts[1].id}/like`).set(ravi.auth);
  await api.put(`/api/posts/${posts[3].id}/like`).set(ravi.auth);
  await api.post(`/api/posts/${posts[2].id}/comments`).set(ravi.auth).send({ text: 'Hi' });

  const walk = async (sort) => {
    const seen = [];
    let cursor;
    do {
      const { body } = await api.get('/api/posts').query({ sort, limit: 2, ...(cursor && { cursor }) });
      seen.push(...body.posts.map((post) => post.text));
      cursor = body.nextCursor;
    } while (cursor);
    return seen;
  };
  assert.deepEqual(await walk('liked'), ['P1', 'P3', 'P4', 'P2', 'P0']);
  assert.deepEqual(await walk('commented'), ['P2', 'P4', 'P3', 'P1', 'P0']);
});

test('"mine" shows only my posts, and only I can delete them', async () => {
  const post = await createPost(asha, 'By Asha');
  await createPost(ravi, 'By Ravi');
  const mine = await api.get('/api/posts').query({ mine: true }).set(asha.auth);
  assert.deepEqual(mine.body.posts.map((p) => p.text), ['By Asha']);
  assert.equal((await api.get('/api/posts').query({ mine: true })).status, 401);

  assert.equal((await api.delete(`/api/posts/${post.id}`).set(ravi.auth)).status, 403);
  assert.equal((await api.delete(`/api/posts/${post.id}`).set(asha.auth)).status, 204);
  assert.equal((await api.delete(`/api/posts/${post.id}`).set(asha.auth)).status, 404);
});

test('only two collections exist: users and posts', async () => {
  await createPost(asha, 'Anything');
  const collections = await mongoose.connection.listCollections();
  assert.deepEqual(collections.map((c) => c.name).sort(), ['posts', 'users']);
});
