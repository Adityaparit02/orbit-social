import { useCallback, useEffect, useReducer, useRef } from 'react';
import { postsApi } from '../api/index.js';
import { useNotify } from '../context/NoticeContext.jsx';

const initialState = { posts: [], cursor: null, status: 'loading', error: null };

function reducer(state, action) {
  switch (action.type) {
    case 'loading':
      return { ...state, status: action.more ? 'loadingMore' : 'loading', error: null };
    case 'loaded': {
      const current = action.more ? state.posts : [];
      // Counts can change between two pages of "Most liked", so a post could arrive twice.
      const known = new Set(current.map((post) => post.id));
      return {
        posts: [...current, ...action.posts.filter((post) => !known.has(post.id))],
        cursor: action.cursor,
        status: 'ready',
        error: null,
      };
    }
    case 'failed':
      return { ...state, status: 'error', error: action.error };
    case 'added':
      return { ...state, posts: [action.post, ...state.posts] };
    case 'patched':
      return {
        ...state,
        posts: state.posts.map((post) =>
          post.id === action.id ? { ...post, ...action.changes } : post,
        ),
      };
    case 'removed':
      return { ...state, posts: state.posts.filter((post) => post.id !== action.id) };
    default:
      return state;
  }
}

const withLike = (post, liked, username) => ({
  likedByMe: liked,
  likesCount: post.likesCount + (liked ? 1 : -1),
  likedBy: liked
    ? [username, ...post.likedBy].slice(0, 3)
    : post.likedBy.filter((name) => name !== username),
});

/** Loads the feed page by page and keeps likes, comments and new posts up to date. */
export function useFeed({ sort, mine, user }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const notify = useNotify();
  const request = useRef(null);
  const likes = useRef(new Map()); // post id -> the latest like state the user wants

  const load = useCallback(
    async (cursor) => {
      // Changing the filter cancels the older request, so its late answer cannot win.
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      const more = Boolean(cursor);
      dispatch({ type: 'loading', more });
      try {
        const page = await postsApi.list({ sort, mine, cursor, signal: controller.signal });
        dispatch({ type: 'loaded', more, posts: page.posts, cursor: page.nextCursor });
      } catch (error) {
        if (error.name !== 'AbortError') dispatch({ type: 'failed', error });
      }
    },
    [sort, mine],
  );

  // user?.id: a login or logout changes which posts show as liked.
  useEffect(() => {
    load();
    return () => request.current?.abort();
  }, [load, user?.id]);

  const patchPost = useCallback((id, changes) => dispatch({ type: 'patched', id, changes }), []);

  /**
   * Optimistic like: the heart changes at once and the request follows. Taps made
   * while a request is running are remembered, and only the final state is sent.
   */
  const toggleLike = useCallback(
    async (post) => {
      const wanted = !post.likedByMe;
      const isSending = likes.current.has(post.id);
      likes.current.set(post.id, wanted);
      patchPost(post.id, withLike(post, wanted, user.username));
      if (isSending) return;

      let sent;
      try {
        let result;
        do {
          sent = likes.current.get(post.id);
          result = await postsApi.setLike(post.id, sent);
        } while (likes.current.get(post.id) !== sent);
        patchPost(post.id, result); // the server's count includes other people's likes
      } catch (error) {
        const { likedByMe, likesCount, likedBy } = post;
        patchPost(post.id, { likedByMe, likesCount, likedBy }); // roll back
        notify(error.message, 'error');
      } finally {
        likes.current.delete(post.id);
      }
    },
    [patchPost, notify, user],
  );

  const addPost = useCallback((post) => dispatch({ type: 'added', post }), []);

  const deletePost = useCallback(
    async (id) => {
      try {
        await postsApi.remove(id);
        dispatch({ type: 'removed', id });
        notify('Post deleted');
      } catch (error) {
        notify(error.message, 'error');
      }
    },
    [notify],
  );

  return {
    ...state,
    hasMore: Boolean(state.cursor),
    reload: useCallback(() => load(), [load]),
    loadMore: useCallback(() => load(state.cursor), [load, state.cursor]),
    addPost,
    deletePost,
    toggleLike,
    patchPost,
  };
}
