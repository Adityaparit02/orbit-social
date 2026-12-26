import ChatBubbleOutlineRounded from '@mui/icons-material/ChatBubbleOutlineRounded';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import FavoriteBorderRounded from '@mui/icons-material/FavoriteBorderRounded';
import FavoriteRounded from '@mui/icons-material/FavoriteRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { memo, useState } from 'react';
import { apiUrl } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { fullDate, timeAgo } from '../utils/time.js';
import { CommentSection } from './CommentSection.jsx';
import { LikesDialog } from './LikesDialog.jsx';
import { UserAvatar } from './UserAvatar.jsx';

/** "Liked by you, ravi and 3 others" */
function likeSummary({ likedBy, likedByMe, likesCount }, username) {
  const others = likedBy.filter((name) => name !== username);
  const names = [...(likedByMe ? ['you'] : []), ...others].slice(0, 2);
  const rest = likesCount - names.length;
  if (rest > 0) return `Liked by ${names.join(', ')} and ${rest} ${rest === 1 ? 'other' : 'others'}`;
  return `Liked by ${names.join(' and ')}`;
}

// memo: liking one post must not re-render every other card in a long feed.
export const PostCard = memo(function PostCard({ post, onLike, onDelete, onPatch }) {
  const { user, requireLogin } = useAuth();
  const [open, setOpen] = useState(null); // 'comments' | 'likes' | 'delete'
  const { author, image } = post;
  const isMine = user?.id === author.id;

  return (
    <Card component="article" aria-label={`Post by ${author.username}`}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2, pt: 2 }}>
        <UserAvatar username={author.username} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography noWrap sx={{ fontWeight: 700, lineHeight: 1.3 }}>
            {author.username}
          </Typography>
          <Typography
            component="time"
            variant="body2"
            color="text.secondary"
            dateTime={post.createdAt}
            title={fullDate(post.createdAt)}
          >
            {timeAgo(post.createdAt)}
          </Typography>
        </Box>
        {isMine && (
          <Tooltip title="Delete post">
            <IconButton aria-label="Delete post" onClick={() => setOpen('delete')}>
              <DeleteOutlineRounded />
            </IconButton>
          </Tooltip>
        )}
      </Box>

      {post.text && (
        <Typography sx={{ px: 2, pt: 1.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
          {post.text}
        </Typography>
      )}

      {image && (
        <Box
          component="img"
          src={apiUrl(image.url)}
          alt={`Shared by ${author.username}`}
          loading="lazy"
          // The known size reserves the space, so the feed does not jump as images load.
          width={image.width}
          height={image.height}
          sx={{ display: 'block', width: 1, height: 'auto', maxHeight: 560, objectFit: 'contain', mt: 1.5, bgcolor: 'background.default' }}
        />
      )}

      {post.likesCount > 0 && (
        <Link
          component="button"
          underline="hover"
          color="text.secondary"
          variant="body2"
          onClick={() => setOpen('likes')}
          sx={{ display: 'block', px: 2, pt: 1.5, textAlign: 'left', overflowWrap: 'anywhere' }}
        >
          {likeSummary(post, user?.username)}
        </Link>
      )}

      <Box sx={{ display: 'flex', gap: 1, px: 1, py: 1 }}>
        <Button
          aria-pressed={post.likedByMe}
          aria-label={`Like, ${post.likesCount}`}
          onClick={() => requireLogin(() => onLike(post))}
          startIcon={
            post.likedByMe ? (
              <FavoriteRounded
                sx={{
                  '@keyframes pop': { '40%': { transform: 'scale(1.35)' } },
                  '@media (prefers-reduced-motion: no-preference)': { animation: 'pop .3s ease-out' },
                }}
              />
            ) : (
              <FavoriteBorderRounded />
            )
          }
          sx={{ px: 1.5, color: post.likedByMe ? 'error.main' : 'text.secondary' }}
        >
          {post.likesCount}
        </Button>
        <Button
          aria-expanded={open === 'comments'}
          aria-label={`Comments, ${post.commentsCount}`}
          onClick={() => setOpen(open === 'comments' ? null : 'comments')}
          startIcon={<ChatBubbleOutlineRounded />}
          sx={{ px: 1.5, color: open === 'comments' ? 'primary.main' : 'text.secondary' }}
        >
          {post.commentsCount}
        </Button>
      </Box>

      {open === 'comments' && (
        <CommentSection
          post={post}
          onCountChange={(commentsCount) => onPatch(post.id, { commentsCount })}
        />
      )}
      {open === 'likes' && <LikesDialog postId={post.id} onClose={() => setOpen(null)} />}

      <Dialog open={open === 'delete'} onClose={() => setOpen(null)}>
        <DialogTitle>Delete this post?</DialogTitle>
        <DialogContent>Its likes and comments will be deleted too. This cannot be undone.</DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setOpen(null)}>Keep post</Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => {
              setOpen(null);
              onDelete(post.id);
            }}
          >
            Delete post
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
});
