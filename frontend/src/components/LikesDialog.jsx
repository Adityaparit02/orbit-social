import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemText from '@mui/material/ListItemText';
import { useEffect, useState } from 'react';
import { postsApi } from '../api/index.js';
import { UserAvatar } from './UserAvatar.jsx';

/** Everyone who liked a post, newest first. */
export function LikesDialog({ postId, onClose }) {
  const [users, setUsers] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    postsApi
      .likes(postId)
      .then((data) => setUsers(data.users))
      .catch((err) => setError(err.message));
  }, [postId]);

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Liked by</DialogTitle>
      <DialogContent>
        {error}
        {!users && !error && <CircularProgress size={24} aria-label="Loading" />}
        <List disablePadding>
          {users?.map((user) => (
            <ListItem key={user.id} disableGutters>
              <ListItemAvatar>
                <UserAvatar username={user.username} size={36} />
              </ListItemAvatar>
              <ListItemText primary={user.username} />
            </ListItem>
          ))}
        </List>
      </DialogContent>
    </Dialog>
  );
}
