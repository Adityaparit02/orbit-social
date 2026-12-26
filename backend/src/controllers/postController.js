import mongoose from 'mongoose';
import { Post } from '../models/Post.js';
import {
  buildFeedPipeline,
  encodeCursor,
  postProjection,
  serializeComment,
  serializePost,
} from '../utils/feed.js';
import { HttpError } from '../utils/httpError.js';

const COMMENTS_PER_PAGE = 10;
const postNotFound = () => new HttpError(404, 'This post no longer exists');
const toObjectId = (id) => new mongoose.Types.ObjectId(id);

export async function listPosts(req, res) {
  const { sort, cursor, limit, mine } = req.valid.query;
  if (mine && !req.user) throw new HttpError(401, 'Please log in to see your posts');

  const posts = await Post.aggregate(
    buildFeedPipeline({
      sort,
      cursor,
      limit,
      viewerId: req.user?.id,
      authorId: mine ? req.user.id : undefined,
    }),
  );
  const hasMore = posts.length > limit;
  if (hasMore) posts.pop();

  res.json({
    posts: posts.map(serializePost),
    nextCursor: hasMore ? encodeCursor(posts.at(-1), sort) : null,
  });
}

export async function createPost(req, res) {
  const text = req.valid.body.text;
  if (!text && !req.image) throw new HttpError(400, 'Add some text or an image');

  const { _id } = await Post.create({
    author: { user: req.user.id, username: req.user.username },
    text,
    image: req.image,
  });
  const [post] = await Post.aggregate([
    { $match: { _id } },
    { $project: postProjection(req.user.id) },
  ]);
  res.status(201).json({ post: serializePost(post) });
}

export async function deletePost(req, res) {
  const { id } = req.valid.params;
  const { deletedCount } = await Post.deleteOne({ _id: id, 'author.user': req.user.id });
  if (!deletedCount) {
    if (await Post.exists({ _id: id })) throw new HttpError(403, 'You can only delete your own posts');
    throw postNotFound();
  }
  res.status(204).end();
}

export async function getImage(req, res) {
  const post = await Post.findById(req.valid.params.id).select('image').lean();
  if (!post?.image) throw new HttpError(404, 'Image not found');
  // A post's image never changes, so browsers may keep it for a year.
  res.set({
    'Content-Type': post.image.contentType,
    'Cache-Control': 'public, max-age=31536000, immutable',
  });
  res.send(Buffer.from(post.image.data.buffer));
}

/*
 * Likes use PUT and DELETE rather than one "toggle" route, so repeating a
 * request (a double tap, or a retry on a weak network) is harmless. The filter
 * and the update run as one atomic operation: no like is lost or counted twice.
 */
async function sendLikeState(req, res, likedByMe) {
  const post = await Post.findById(req.valid.params.id).select('likesCount likes.username').lean();
  if (!post) throw postNotFound();
  res.json({
    likedByMe,
    likesCount: post.likesCount,
    likedBy: post.likes.slice(-3).reverse().map((like) => like.username),
  });
}

export async function likePost(req, res) {
  const { id, username } = req.user;
  await Post.updateOne(
    { _id: req.valid.params.id, 'likes.user': { $ne: id } },
    { $push: { likes: { user: id, username } }, $inc: { likesCount: 1 } },
    { timestamps: false },
  );
  await sendLikeState(req, res, true);
}

export async function unlikePost(req, res) {
  const { id } = req.user;
  await Post.updateOne(
    { _id: req.valid.params.id, 'likes.user': id },
    { $pull: { likes: { user: id } }, $inc: { likesCount: -1 } },
    { timestamps: false },
  );
  await sendLikeState(req, res, false);
}

export async function listLikes(req, res) {
  const post = await Post.findById(req.valid.params.id).select('likes').lean();
  if (!post) throw postNotFound();
  res.json({
    users: post.likes.reverse().map((like) => ({ id: like.user.toString(), username: like.username })),
  });
}

/** Newest page first; "before" is the id of the oldest comment already shown. */
export async function listComments(req, res) {
  const { before } = req.valid.query;
  const older = before
    ? { $filter: { input: '$comments', cond: { $lt: ['$$this._id', toObjectId(before)] } } }
    : '$comments';
  const [post] = await Post.aggregate([
    { $match: { _id: toObjectId(req.valid.params.id) } },
    { $project: { comments: { $slice: [older, -(COMMENTS_PER_PAGE + 1)] } } },
  ]);
  if (!post) throw postNotFound();
  const hasMore = post.comments.length > COMMENTS_PER_PAGE;
  res.json({
    comments: post.comments.slice(-COMMENTS_PER_PAGE).map(serializeComment),
    hasMore,
  });
}

export async function addComment(req, res) {
  const comment = {
    _id: new mongoose.Types.ObjectId(),
    user: req.user.id,
    username: req.user.username,
    text: req.valid.body.text,
    createdAt: new Date(),
  };
  const post = await Post.findByIdAndUpdate(
    req.valid.params.id,
    { $push: { comments: comment }, $inc: { commentsCount: 1 } },
    { returnDocument: 'after', timestamps: false },
  ).select('commentsCount');
  if (!post) throw postNotFound();
  res.status(201).json({ comment: serializeComment(comment), commentsCount: post.commentsCount });
}

export async function deleteComment(req, res) {
  const { id, commentId } = req.valid.params;
  const own = { _id: commentId, user: req.user.id };
  const post = await Post.findOneAndUpdate(
    { _id: id, comments: { $elemMatch: own } },
    { $pull: { comments: own }, $inc: { commentsCount: -1 } },
    { returnDocument: 'after', timestamps: false },
  ).select('commentsCount');
  if (!post) throw new HttpError(404, 'Comment not found, or it is not yours to delete');
  res.json({ commentsCount: post.commentsCount });
}
