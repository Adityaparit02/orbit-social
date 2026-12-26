/*
 * Fills an empty database with sample accounts, posts, likes and comments.
 *   npm run seed            does nothing if there is content already, so it is safe on every deploy
 *   npm run seed -- --reset first removes the sample accounts and their posts
 * Real accounts and their posts are never touched.
 */
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { imageSize } from 'image-size';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { Post } from '../src/models/Post.js';
import { User } from '../src/models/User.js';

const DEMO_PASSWORD = 'orbit-demo-2026';
const USERNAMES = ['demo', 'meera_k', 'rohan_dev', 'sana_writes', 'kabir_runs', 'tara_plants'];
const emailOf = (username) => `${username}@example.com`;

const POSTS = [
  { by: 'rohan_dev', text: 'Finally fixed a bug that took me three evenings. It was a missing await. It is always a missing await.', likes: 5, comments: [['meera_k', 'I felt this one.'], ['demo', 'Three evenings is quick for a missing await!']] },
  { by: 'tara_plants', text: 'First sprout on the balcony this winter.', image: 'plant.jpg', likes: 4, comments: [['sana_writes', 'So good! What is it?'], ['tara_plants', 'Tulsi, from seed.']] },
  { by: 'sana_writes', text: 'Small habit that is working for me: write tomorrow\'s first task on paper before closing the laptop.', likes: 3, comments: [['kabir_runs', 'Trying this tonight.']] },
  { by: 'kabir_runs', image: 'hills.jpg', likes: 5, comments: [['rohan_dev', 'Which trail is this?']] },
  { by: 'meera_k', text: 'What is one tool you started using this year and cannot work without now?', likes: 2, comments: [['rohan_dev', 'A second monitor. Late to the party, I know.'], ['sana_writes', 'A kitchen timer.'], ['kabir_runs', 'Noise-cancelling headphones.'], ['tara_plants', 'A notebook that fits in my pocket.']] },
  { by: 'rohan_dev', text: 'Tonight\'s plan: chai, one side project, no new side projects.', image: 'desk.jpg', likes: 4, comments: [['meera_k', 'The last part is the hard one.']] },
  { by: 'kabir_runs', text: '10 km done before sunrise. Cold hands, happy legs.', likes: 3, comments: [] },
  { by: 'tara_plants', text: 'Reminder: overwatering harms more houseplants than forgetting to water them.', likes: 2, comments: [['demo', 'My cactus would like a word.']] },
  { by: 'meera_k', text: 'Explained recursion to my younger brother today. Then I had to explain it again. And again.', likes: 5, comments: [['sana_writes', 'Did he reach the base case?']] },
  { by: 'sana_writes', text: 'Finished my 20th book of the year with a week to spare.', likes: 4, comments: [['tara_plants', 'Share the list please!']] },
  { by: 'kabir_runs', text: 'Looking for running partners in Pune on Sunday mornings. Slow pace, good breakfast afterwards.', likes: 1, comments: [] },
  { by: 'rohan_dev', text: 'Read the error message. Then read it again, slowly. That is the whole debugging tip.', likes: 5, comments: [['demo', 'Printing this out.']] },
  { by: 'meera_k', text: 'Hello Orbit! What is everybody working on?', likes: 2, comments: [['rohan_dev', 'A tiny weather app.']] },
];

async function loadImage(name) {
  const data = await readFile(new URL(`./images/${name}`, import.meta.url));
  const { width, height } = imageSize(data);
  return { data, contentType: 'image/jpeg', width, height };
}

await connectDB(env.mongoUri);
try {
  const emails = USERNAMES.map(emailOf);
  if (process.argv.includes('--reset')) {
    const ids = await User.find({ email: { $in: emails } }).distinct('_id');
    await Post.deleteMany({ 'author.user': { $in: ids } });
    await User.deleteMany({ _id: { $in: ids } });
  }

  if ((await Post.exists({})) || (await User.exists({ email: { $in: emails } }))) {
    console.log('The database already has content, so nothing was added.');
  } else {
    const users = {};
    for (const username of USERNAMES) {
      // Only "demo" has a known password. The others cannot be logged in to.
      const password = username === 'demo' ? DEMO_PASSWORD : randomBytes(24).toString('hex');
      users[username] = await User.create({
        username,
        email: emailOf(username),
        passwordHash: await User.hashPassword(password),
      });
    }
    const person = (username) => ({ user: users[username]._id, username });

    // Oldest first, because the feed orders posts by _id.
    for (const [index, sample] of [...POSTS].reverse().entries()) {
      const age = (POSTS.length - index) * 5 * 60 * 60 * 1000;
      const createdAt = new Date(Date.now() - age);
      const comments = sample.comments.map(([by, text], i) => ({
        ...person(by),
        text,
        createdAt: new Date(createdAt.getTime() + (i + 1) * 20 * 60 * 1000),
      }));
      const likes = USERNAMES.filter((name) => name !== sample.by && name !== 'demo')
        .concat('demo')
        .slice(0, sample.likes)
        .map(person);
      await Post.create({
        author: person(sample.by),
        text: sample.text,
        image: sample.image && (await loadImage(sample.image)),
        likes,
        comments,
        likesCount: likes.length,
        commentsCount: comments.length,
        createdAt,
      });
    }
    console.log(`Added ${USERNAMES.length} users and ${POSTS.length} posts.`);
    console.log(`Demo login: ${emailOf('demo')} / ${DEMO_PASSWORD}`);
  }
} finally {
  await disconnectDB();
}
