import mongoose from 'mongoose';
import { HttpError } from './httpError.js';

/*
 * Cursor pagination.
 *
 * "skip 20, take 10" makes MongoDB walk past every skipped post, and it repeats
 * posts when somebody publishes while you are scrolling. A cursor instead
 * remembers the last post you saw, and the next page starts right after it.
 */
const SORT_FIELDS = { latest: null, liked: 'likesCount', commented: 'commentsCount' };

export const FEED_SORTS = Object.keys(SORT_FIELDS);

export function encodeCursor(post, sort) {
  const field = SORT_FIELDS[sort];
  const parts = field ? [post._id, post[field]] : [post._id];
  return Buffer.from(parts.join(':')).toString('base64url');
}

function decodeCursor(cursor, field) {
  const [id, count] = Buffer.from(cursor, 'base64url').toString().split(':');
  const validCount = !field || /^\d+$/.test(count ?? '');
  if (!/^[a-f\d]{24}$/i.test(id) || !validCount) throw new HttpError(400, 'Invalid cursor');
  return { id: new mongoose.Types.ObjectId(id), count: Number(count) };
}

function afterCursor(cursor, field) {
  if (!cursor) return {};
  const { id, count } = decodeCursor(cursor, field);
  if (!field) return { _id: { $lt: id } };
  return { $or: [{ [field]: { $lt: count } }, { [field]: count, _id: { $lt: id } }] };
}

/** The shape of a post in API responses. The image bytes are never included. */
export const postProjection = (viewerId) => ({
  author: 1,
  text: 1,
  createdAt: 1,
  likesCount: 1,
  commentsCount: 1,
  'image.width': 1,
  'image.height': 1,
  likedBy: { $slice: ['$likes.username', -3] },
  likedByMe: viewerId
    ? { $in: [new mongoose.Types.ObjectId(viewerId), '$likes.user'] }
    : { $literal: false },
});

export function buildFeedPipeline({ sort, cursor, limit, authorId, viewerId }) {
  const field = SORT_FIELDS[sort];
  const match = afterCursor(cursor, field);
  if (authorId) match['author.user'] = new mongoose.Types.ObjectId(authorId);

  return [
    { $match: match },
    { $sort: field ? { [field]: -1, _id: -1 } : { _id: -1 } },
    // One extra post tells us whether another page exists, without a count query.
    { $limit: limit + 1 },
    { $project: postProjection(viewerId) },
  ];
}

export function serializePost(post) {
  return {
    id: post._id.toString(),
    author: { id: post.author.user.toString(), username: post.author.username },
    text: post.text,
    image: post.image
      ? { url: `/api/posts/${post._id}/image`, width: post.image.width, height: post.image.height }
      : null,
    createdAt: post.createdAt,
    likesCount: post.likesCount,
    commentsCount: post.commentsCount,
    likedBy: [...post.likedBy].reverse(), // newest first
    likedByMe: post.likedByMe,
  };
}

export const serializeComment = (comment) => ({
  id: comment._id.toString(),
  user: { id: comment.user.toString(), username: comment.username },
  text: comment.text,
  createdAt: comment.createdAt,
});
