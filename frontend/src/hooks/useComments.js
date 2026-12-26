import { useCallback, useEffect, useState } from 'react';
import { postsApi } from '../api/index.js';
import { useNotify } from '../context/NoticeContext.jsx';

/** Comments of one open post, oldest first. onCountChange keeps the card's total in step. */
export function useComments(post, user, onCountChange) {
  const [comments, setComments] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [status, setStatus] = useState('loading');
  const notify = useNotify();
  const { id: postId, commentsCount } = post;

  const load = useCallback(
    async (before) => {
      try {
        const page = await postsApi.comments(postId, before);
        setComments((current) => (before ? [...page.comments, ...current] : page.comments));
        setHasMore(page.hasMore);
        setStatus('ready');
      } catch {
        setStatus('error');
      }
    },
    [postId],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request
    load();
  }, [load]);

  /** Shows the comment at once; returns false (and removes it again) if saving fails. */
  const addComment = async (text) => {
    const temporaryId = `sending-${Date.now()}`;
    const draft = {
      id: temporaryId,
      user: { id: user.id, username: user.username },
      text,
      createdAt: new Date().toISOString(),
      sending: true,
    };
    setComments((current) => [...current, draft]);
    onCountChange(commentsCount + 1);
    try {
      const saved = await postsApi.addComment(postId, text);
      setComments((current) => current.map((c) => (c.id === temporaryId ? saved.comment : c)));
      onCountChange(saved.commentsCount);
      return true;
    } catch (error) {
      setComments((current) => current.filter((c) => c.id !== temporaryId));
      onCountChange(commentsCount);
      notify(error.message, 'error');
      return false;
    }
  };

  const removeComment = async (commentId) => {
    try {
      const result = await postsApi.removeComment(postId, commentId);
      setComments((current) => current.filter((c) => c.id !== commentId));
      onCountChange(result.commentsCount);
    } catch (error) {
      notify(error.message, 'error');
    }
  };

  return {
    comments,
    hasMore,
    status,
    addComment,
    removeComment,
    loadEarlier: () => load(comments[0].id),
    retry: () => {
      setStatus('loading');
      load();
    },
  };
}
