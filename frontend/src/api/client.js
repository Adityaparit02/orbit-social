const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');
const TOKEN_KEY = 'orbit.token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Turns a path from the API, such as a post image, into a full address. */
export const apiUrl = (path) => `${API_URL}${path}`;

export class ApiError extends Error {
  constructor(message, status = 0, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

let onSessionExpired = () => {};
/** AuthContext registers here to log the user out when the server rejects the token. */
export const setSessionExpiredHandler = (handler) => {
  onSessionExpired = handler;
};

/** The one place that talks to the network: adds the token, parses JSON, unifies errors. */
export async function request(path, { method = 'GET', body, signal } = {}) {
  const token = tokenStore.get();
  const isForm = body instanceof FormData;
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !isForm) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(apiUrl(path), {
      method,
      headers,
      signal,
      body: isForm || !body ? body : JSON.stringify(body),
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('Could not reach the server. Check your connection and try again');
  }

  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && token) onSessionExpired();
    throw new ApiError(
      data?.error ?? 'Something went wrong. Please try again',
      response.status,
      data?.fields,
    );
  }
  return data;
}
