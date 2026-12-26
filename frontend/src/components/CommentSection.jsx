import CloseRounded from '@mui/icons-material/CloseRounded';
import SendRounded from '@mui/icons-material/SendRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import InputBase from '@mui/material/InputBase';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useComments } from '../hooks/useComments.js';
import { timeAgo } from '../utils/time.js';
import { UserAvatar } from './UserAvatar.jsx';

function Comment({ comment, canDelete, onDelete }) {
  return (
    <Box component="li" sx={{ display: 'flex', gap: 1.25, opacity: comment.sending ? 0.6 : 1 }}>
      <UserAvatar username={comment.user.username} size={32} />
      <Box sx={{ minWidth: 0, bgcolor: 'background.default', borderRadius: '14px', px: 1.5, py: 1 }}>
        <Typography variant="body2" sx={{ fontWeight: 700 }}>
          {comment.user.username}{' '}
          <Typography component="span" variant="body2" color="text.secondary">
            {timeAgo(comment.createdAt)}
          </Typography>
        </Typography>
        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
          {comment.text}
        </Typography>
      </Box>
      {canDelete && (
        <IconButton
          size="small"
          aria-label="Delete comment"
          onClick={onDelete}
          sx={{ alignSelf: 'center' }}
        >
          <CloseRounded fontSize="small" />
        </IconButton>
      )}
    </Box>
  );
}

export function CommentSection({ post, onCountChange }) {
  const { user, requireLogin } = useAuth();
  const [text, setText] = useState('');
  const { comments, hasMore, status, addComment, removeComment, loadEarlier, retry } = useComments(
    post,
    user,
    onCountChange,
  );

  const submit = (event) => {
    event.preventDefault();
    const value = text.trim();
    if (!value) return;
    requireLogin(async () => {
      setText('');
      if (!(await addComment(value))) setText(value); // give the words back on failure
    });
  };

  return (
    <Box sx={{ borderTop: 1, borderColor: 'divider', p: 2 }}>
      {status === 'loading' && <CircularProgress size={22} aria-label="Loading comments" />}
      {status === 'error' && (
        <Typography variant="body2">
          Comments could not be loaded. <Button size="small" onClick={retry}>Try again</Button>
        </Typography>
      )}
      {hasMore && (
        <Button size="small" onClick={loadEarlier} sx={{ mb: 1 }}>
          View earlier comments
        </Button>
      )}
      {status === 'ready' && comments.length === 0 && (
        <Typography variant="body2" color="text.secondary">
          No comments yet. Start the conversation.
        </Typography>
      )}
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1.25 }}>
        {comments.map((comment) => (
          <Comment
            key={comment.id}
            comment={comment}
            canDelete={!comment.sending && comment.user.id === user?.id}
            onDelete={() => removeComment(comment.id)}
          />
        ))}
      </Box>
      <Box
        component="form"
        onSubmit={submit}
        sx={{ display: 'flex', mt: 2, pl: 2, pr: 0.5, py: 0.25, border: 1, borderColor: 'divider', borderRadius: 6, '&:focus-within': { borderColor: 'primary.main' } }}
      >
        <InputBase
          fullWidth
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={user ? 'Write a comment' : 'Log in to comment'}
          inputProps={{ maxLength: 500, 'aria-label': 'Write a comment' }}
        />
        <IconButton type="submit" color="primary" aria-label="Send comment" disabled={!text.trim()}>
          <SendRounded />
        </IconButton>
      </Box>
    </Box>
  );
}
