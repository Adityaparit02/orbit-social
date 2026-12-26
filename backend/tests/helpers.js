import { MongoMemoryServer } from 'mongodb-memory-server-core';
import request from 'supertest';

// Must be set before the app (and so config/env.js) is imported.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
process.env.MONGODB_URI = 'set-by-startTestApp';

/** Starts the app on a real, temporary MongoDB, so queries are tested for real. */
export async function startTestApp() {
  const mongo = await MongoMemoryServer.create();
  const { connectDB, disconnectDB } = await import('../src/config/db.js');
  const { app } = await import('../src/app.js');
  await connectDB(mongo.getUri('orbit-test'));
  return {
    api: request(app),
    stop: async () => {
      await disconnectDB();
      await mongo.stop();
    },
  };
}

export async function createUser(api, username) {
  const res = await api
    .post('/api/auth/signup')
    .send({ username, email: `${username}@example.com`, password: 'password123' });
  return { ...res.body.user, auth: { Authorization: `Bearer ${res.body.token}` } };
}

/** A valid 1x1 PNG. */
export const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);
