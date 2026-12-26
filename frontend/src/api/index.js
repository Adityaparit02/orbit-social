import { request } from './client.js';

export const authApi = {
  signup: (details) => request('/api/auth/signup', { method: 'POST', body: details }),
  login: (details) => request('/api/auth/login', { method: 'POST', body: details }),
  me: () => request('/api/auth/me'),
};

export const postsApi = {
  list({ sort, mine, cursor, signal }) {
    const query = new URLSearchParams({ sort, mine, limit: 10 });
    if (cursor) query.set('cursor', cursor);
    return request(`/api/posts?${query}`, { signal });
  },
  create({ text, image }) {
    const form = new FormData();
    form.append('text', text);
    if (image) form.append('image', image, 'image');
    return request('/api/posts', { method: 'POST', body: form });
  },
  remove: (id) => request(`/api/posts/${id}`, { method: 'DELETE' }),
  setLike: (id, liked) => request(`/api/posts/${id}/like`, { method: liked ? 'PUT' : 'DELETE' }),
  likes: (id) => request(`/api/posts/${id}/likes`),
  comments: (id, before) =>
    request(`/api/posts/${id}/comments${before ? `?before=${before}` : ''}`),
  addComment: (id, text) =>
    request(`/api/posts/${id}/comments`, { method: 'POST', body: { text } }),
  removeComment: (id, commentId) =>
    request(`/api/posts/${id}/comments/${commentId}`, { method: 'DELETE' }),
};
