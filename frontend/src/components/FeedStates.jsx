import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import { useEffect, useState } from 'react';

const PostSkeleton = () => (
  <Card sx={{ p: 2 }}>
    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
      <Skeleton variant="circular" width={42} height={42} />
      <Skeleton width={130} />
    </Box>
    <Skeleton sx={{ mt: 1.5 }} />
    <Skeleton width="65%" />
    <Skeleton variant="rounded" height={170} sx={{ mt: 1.5 }} />
  </Card>
);

/** Placeholders, plus an explanation when a sleeping free-tier server is slow to wake. */
export function FeedLoading() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <Box role="status" aria-label="Loading posts" sx={{ display: 'grid', gap: 2 }}>
      {slow && (
        <Card sx={{ p: 2, bgcolor: 'secondary.light' }}>
          <Typography variant="body2">
            The server is waking up. It sleeps when nobody is using it, so the first visit can take
            about a minute.
          </Typography>
        </Card>
      )}
      <PostSkeleton />
      <PostSkeleton />
    </Box>
  );
}

export function FeedMessage({ title, children, actionLabel, onAction }) {
  return (
    <Card sx={{ px: 3, py: 5, textAlign: 'center' }}>
      <Typography variant="h2" component="p" gutterBottom>
        {title}
      </Typography>
      <Typography color="text.secondary">{children}</Typography>
      {actionLabel && (
        <Button variant="contained" onClick={onAction} sx={{ mt: 2.5 }}>
          {actionLabel}
        </Button>
      )}
    </Card>
  );
}
