import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { Composer, focusComposer } from '../components/Composer.jsx';
import { FeedLoading, FeedMessage } from '../components/FeedStates.jsx';
import { FeedTabs } from '../components/FeedTabs.jsx';
import { PostCard } from '../components/PostCard.jsx';
import { WelcomeBanner } from '../components/WelcomeBanner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useFeed } from '../hooks/useFeed.js';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll.js';

/** The public feed, or only the user's own posts when `mine` is set. */
export function FeedPage({ mine = false }) {
  const { user } = useAuth();
  const [sort, setSort] = useState('latest');
  const feed = useFeed({ sort, mine, user });
  const { posts, status, hasMore } = feed;
  const loadMoreRef = useInfiniteScroll(feed.loadMore, hasMore && status === 'ready');
  const isEmpty = posts.length === 0;

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2 }}>
      {mine && <Typography variant="h1">My posts</Typography>}
      {user ? <Composer user={user} onCreated={feed.addPost} /> : <WelcomeBanner />}
      <FeedTabs value={sort} onChange={setSort} />

      {status === 'loading' && <FeedLoading />}

      {status !== 'loading' &&
        posts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            onLike={feed.toggleLike}
            onDelete={feed.deletePost}
            onPatch={feed.patchPost}
          />
        ))}

      {status === 'ready' && isEmpty && (
        <FeedMessage
          title={mine ? 'You have not posted yet' : 'No posts yet'}
          actionLabel={user && 'Write a post'}
          onAction={focusComposer}
        >
          {user ? 'Share a thought, a photo, or both.' : 'Sign up and be the first to share something.'}
        </FeedMessage>
      )}

      {status === 'error' && (
        <FeedMessage
          title="Posts could not be loaded"
          actionLabel="Try again"
          onAction={isEmpty ? feed.reload : feed.loadMore}
        >
          {feed.error.message}
        </FeedMessage>
      )}

      <Box ref={loadMoreRef} sx={{ textAlign: 'center', py: hasMore || !isEmpty ? 1 : 0 }}>
        {status === 'loadingMore' && <CircularProgress size={28} aria-label="Loading more posts" />}
        {status === 'ready' && hasMore && <Button onClick={feed.loadMore}>Load more posts</Button>}
        {status === 'ready' && !hasMore && !isEmpty && (
          <Typography variant="body2" color="text.secondary">
            You are all caught up
          </Typography>
        )}
      </Box>
    </Box>
  );
}
