import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import { createContext, useCallback, useContext, useState } from 'react';

const NoticeContext = createContext(() => {});

/** Returns notify(message, severity) for short messages at the bottom of the screen. */
export const useNotify = () => useContext(NoticeContext);

export function NoticeProvider({ children }) {
  const [notice, setNotice] = useState({ open: false, message: '', severity: 'success' });
  const notify = useCallback(
    (message, severity = 'success') => setNotice({ open: true, message, severity }),
    [],
  );
  const close = (_event, reason) => {
    if (reason !== 'clickaway') setNotice((current) => ({ ...current, open: false }));
  };

  return (
    <NoticeContext.Provider value={notify}>
      {children}
      <Snackbar
        open={notice.open}
        autoHideDuration={4000}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        sx={{ mb: { xs: 9, md: 2 } }}
      >
        <Alert severity={notice.severity} variant="filled" onClose={close}>
          {notice.message}
        </Alert>
      </Snackbar>
    </NoticeContext.Provider>
  );
}
