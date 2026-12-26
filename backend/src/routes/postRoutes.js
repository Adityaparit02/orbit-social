import { Router } from 'express';
import * as posts from '../controllers/postController.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { writeLimiter } from '../middleware/rateLimit.js';
import { uploadImage } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  commentBodySchema,
  commentParamsSchema,
  commentsQuerySchema,
  feedQuerySchema,
  postBodySchema,
  postParamsSchema,
} from './schemas.js';

export const postRoutes = Router();

const postId = validate(postParamsSchema, 'params');
const member = [writeLimiter, requireAuth]; // every change needs a logged-in user

// Reading is public
postRoutes.get('/', optionalAuth, validate(feedQuerySchema, 'query'), posts.listPosts);
postRoutes.get('/:id/image', postId, posts.getImage);
postRoutes.get('/:id/likes', postId, posts.listLikes);
postRoutes.get('/:id/comments', postId, validate(commentsQuerySchema, 'query'), posts.listComments);

// Writing needs an account
postRoutes.post('/', member, uploadImage, validate(postBodySchema), posts.createPost);
postRoutes.delete('/:id', member, postId, posts.deletePost);
postRoutes.put('/:id/like', member, postId, posts.likePost);
postRoutes.delete('/:id/like', member, postId, posts.unlikePost);
postRoutes.post('/:id/comments', member, postId, validate(commentBodySchema), posts.addComment);
postRoutes.delete(
  '/:id/comments/:commentId',
  member,
  validate(commentParamsSchema, 'params'),
  posts.deleteComment,
);
