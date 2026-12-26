import { createTheme } from '@mui/material/styles';

export const brandGradient = 'linear-gradient(105deg, #2450d8 0%, #1b62e8 45%, #1f86ea 100%)';

export const theme = createTheme({
  palette: {
    primary: { main: '#1b62e8', dark: '#154fc0', light: '#e6effe' },
    secondary: { main: '#c8430f', light: '#fff0e8', contrastText: '#fff' },
    error: { main: '#d3264a' },
    background: { default: '#eef3fb', paper: '#fff' },
    text: { primary: '#14213d', secondary: '#54617c' },
    divider: '#dfe7f3',
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: '"Figtree Variable", system-ui, sans-serif',
    h1: { fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.02em' },
    h2: { fontSize: '1.15rem', fontWeight: 700 },
    button: { textTransform: 'none', fontWeight: 700 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 999 } },
    },
    MuiButtonBase: { styleOverrides: { root: { fontFamily: 'inherit' } } },
    MuiPaper: { defaultProps: { elevation: 0 } },
    MuiCard: { styleOverrides: { root: { border: '1px solid #dfe7f3', borderRadius: 18 } } },
  },
});
