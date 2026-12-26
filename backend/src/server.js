import { app } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';

try {
  await connectDB(env.mongoUri);
} catch (err) {
  console.error('Could not connect to MongoDB:', err.message);
  process.exit(1);
}

const server = app.listen(env.port, () => console.log(`Orbit API is running on port ${env.port}`));

// Render sends SIGTERM before replacing an instance: finish open requests first.
process.on('SIGTERM', () => {
  server.close(async () => {
    await disconnectDB();
    process.exit(0);
  });
});
