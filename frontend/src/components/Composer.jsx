import CloseRounded from '@mui/icons-material/CloseRounded';
import ImageRounded from '@mui/icons-material/ImageRounded';
import SendRounded from '@mui/icons-material/SendRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import InputBase from '@mui/material/InputBase';
import Typography from '@mui/material/Typography';
import { useEffect, useRef, useState } from 'react';
import { postsApi } from '../api/index.js';
import { useNotify } from '../context/NoticeContext.jsx';
import { compressImage } from '../utils/compressImage.js';
import { UserAvatar } from './UserAvatar.jsx';

const MAX_LENGTH = 1000;
const INPUT_ID = 'new-post-text';

/** Used by the "New post" navigation item. */
export function focusComposer() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
  document.getElementById(INPUT_ID)?.focus({ preventScroll: true });
}

export function Composer({ user, onCreated }) {
  const [text, setText] = useState('');
  const [image, setImage] = useState(null); // { blob, url }
  const [busy, setBusy] = useState(false);
  const fileInput = useRef(null);
  const notify = useNotify();

  // Free the preview's memory when it is replaced or removed.
  useEffect(() => () => image && URL.revokeObjectURL(image.url), [image]);

  const chooseImage = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      const blob = await compressImage(file);
      setImage({ blob, url: URL.createObjectURL(blob) });
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const pasteImage = (event) => {
    const file = [...event.clipboardData.files].find((item) => item.type.startsWith('image/'));
    if (file) {
      event.preventDefault();
      chooseImage(file);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const { post } = await postsApi.create({ text: text.trim(), image: image?.blob });
      onCreated(post);
      setText('');
      setImage(null);
      notify('Your post is live');
    } catch (error) {
      notify(error.message, 'error'); // the draft stays, so nothing is lost
    } finally {
      setBusy(false);
    }
  };

  const remaining = MAX_LENGTH - text.length;

  return (
    <Card component="form" onSubmit={submit} sx={{ p: 2 }}>
      <Box sx={{ display: 'flex', gap: 1.5 }}>
        <UserAvatar username={user.username} />
        <InputBase
          multiline
          fullWidth
          minRows={2}
          maxRows={10}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onPaste={pasteImage}
          placeholder="What's on your mind?"
          inputProps={{ id: INPUT_ID, maxLength: MAX_LENGTH, 'aria-label': 'Write a post' }}
          sx={{ fontSize: '1.05rem', alignItems: 'flex-start', pt: 0.75 }}
        />
      </Box>

      {image && (
        <Box sx={{ position: 'relative', mt: 1.5 }}>
          <Box
            component="img"
            src={image.url}
            alt="Your selected image"
            sx={{ display: 'block', width: 1, maxHeight: 340, objectFit: 'contain', borderRadius: '12px', bgcolor: 'background.default' }}
          />
          <IconButton
            aria-label="Remove image"
            onClick={() => setImage(null)}
            sx={{ position: 'absolute', top: 8, right: 8, color: '#fff', bgcolor: 'rgba(20,33,61,.75)', '&:hover': { bgcolor: 'text.primary' } }}
          >
            <CloseRounded />
          </IconButton>
        </Box>
      )}

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mt: 1.5, pt: 1.5, borderTop: 1, borderColor: 'divider' }}>
        <input
          ref={fileInput}
          hidden
          type="file"
          accept="image/*"
          data-testid="image-input"
          onChange={(event) => {
            chooseImage(event.target.files[0]);
            event.target.value = ''; // lets the same file be chosen again
          }}
        />
        <Button startIcon={<ImageRounded />} disabled={busy} onClick={() => fileInput.current.click()}>
          {image ? 'Change photo' : 'Photo'}
        </Button>
        <Box sx={{ flex: 1 }} />
        {remaining <= 100 && (
          <Typography variant="body2" color={remaining <= 20 ? 'error' : 'text.secondary'}>
            {remaining} left
          </Typography>
        )}
        <Button
          type="submit"
          variant="contained"
          disabled={busy || (!text.trim() && !image)}
          endIcon={busy ? <CircularProgress size={16} color="inherit" /> : <SendRounded />}
        >
          Post
        </Button>
      </Box>
    </Card>
  );
}
