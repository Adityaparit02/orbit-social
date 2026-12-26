import mongoose from 'mongoose';
import { Post } from '../models/Post.js';
import { User } from '../models/User.js';

export async function connectDB(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  // Wait for the indexes: the unique ones are what guarantee no duplicate accounts.
  await Promise.all([User.init(), Post.init()]);
}

export const disconnectDB = () => mongoose.disconnect();

export const isDBConnected = () => mongoose.connection.readyState === 1;
