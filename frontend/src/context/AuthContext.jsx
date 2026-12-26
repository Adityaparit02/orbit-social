import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/index.js';
import { setSessionExpiredHandler, tokenStore } from '../api/client.js';
import { useNotify } from './NoticeContext.jsx';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

const USER_KEY = 'orbit.user';
const savedUser = () => {
  try {
    return tokenStore.get() ? JSON.parse(localStorage.getItem(USER_KEY)) : null;
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  // Starting from the saved user avoids a flash of the logged-out page on refresh.
  const [user, setUser] = useState(savedUser);
  const navigate = useNavigate();
  const notify = useNotify();

  const startSession = useCallback(({ token, user: nextUser }) => {
    tokenStore.set(token);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    tokenStore.clear();
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  useEffect(() => {
    setSessionExpiredHandler(() => {
      logout();
      notify('Your session has ended. Please log in again', 'info');
    });
    // Confirm a saved session with the server. A 401 is handled just above, and
    // a network error should not log anybody out.
    if (tokenStore.get()) authApi.me().catch(() => {});
  }, [logout, notify]);

  const value = useMemo(
    () => ({
      user,
      logout,
      login: async (details) => startSession(await authApi.login(details)),
      signup: async (details) => startSession(await authApi.signup(details)),
      /** Runs the action for members; sends visitors to the login page. */
      requireLogin: (action) => {
        if (user) return action();
        notify('Log in to join the conversation', 'info');
        return navigate('/login');
      },
    }),
    [user, logout, startSession, navigate, notify],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
