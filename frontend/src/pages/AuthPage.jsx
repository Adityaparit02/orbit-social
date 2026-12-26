import VisibilityOffRounded from '@mui/icons-material/VisibilityOffRounded';
import VisibilityRounded from '@mui/icons-material/VisibilityRounded';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import MuiLink from '@mui/material/Link';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Brand } from '../components/Brand.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { brandGradient } from '../theme.js';

const COPY = {
  login: {
    title: 'Welcome back',
    button: 'Log in',
    busy: 'Logging in…',
    question: 'New to Orbit?',
    link: 'Create an account',
    to: '/signup',
  },
  signup: {
    title: 'Create your account',
    button: 'Sign up',
    busy: 'Creating your account…',
    question: 'Already have an account?',
    link: 'Log in',
    to: '/login',
  },
};

/** Login and signup share one form; signup only adds the username field. */
export function AuthPage({ mode }) {
  const auth = useAuth();
  const copy = COPY[mode];
  const isSignup = mode === 'signup';
  const [values, setValues] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Also what sends the user to the feed after a successful login or signup.
  if (auth.user) return <Navigate to="/" replace />;

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { username, email, password } = values;
      await (isSignup ? auth.signup({ username, email, password }) : auth.login({ email, password }));
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  const fields = error?.fields ?? {};
  const field = (name, hint) => ({
    name,
    value: values[name],
    onChange: (event) => setValues({ ...values, [name]: event.target.value }),
    error: Boolean(fields[name]),
    helperText: fields[name] ?? hint,
    fullWidth: true,
    required: true,
  });

  return (
    <Box
      component="main"
      sx={{
        minHeight: '100dvh',
        display: 'grid',
        justifyItems: 'center',
        alignContent: 'center',
        gap: 3,
        px: 2,
        py: 4,
        // The brand colour meets the page in a curve, like the TaskPlanet screens.
        '&::before': {
          content: '""',
          position: 'fixed',
          inset: '0 0 auto 0',
          height: '46vh',
          zIndex: -1,
          background: brandGradient,
          borderRadius: '0 0 50% 50% / 0 0 90px 90px',
        },
      }}
    >
      <Link to="/" aria-label="Orbit home" style={{ textDecoration: 'none' }}>
        <Brand color="#fff" />
      </Link>
      <Card
        component="form"
        noValidate
        onSubmit={submit}
        sx={{ width: 1, maxWidth: 420, p: { xs: 2.5, sm: 4 }, display: 'grid', gap: 2 }}
      >
        <Typography variant="h1">{copy.title}</Typography>
        {error && Object.keys(fields).length === 0 && <Alert severity="error">{error.message}</Alert>}
        {isSignup && (
          <TextField
            label="Username"
            autoComplete="username"
            {...field('username', 'Shown on your posts, likes and comments')}
          />
        )}
        <TextField label="Email" type="email" autoComplete="email" {...field('email')} />
        <TextField
          label="Password"
          type={showPassword ? 'text' : 'password'}
          autoComplete={isSignup ? 'new-password' : 'current-password'}
          {...field('password', isSignup ? 'At least 8 characters' : undefined)}
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    edge="end"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <VisibilityOffRounded /> : <VisibilityRounded />}
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />
        <Button type="submit" variant="contained" size="large" disabled={busy}>
          {busy ? copy.busy : copy.button}
        </Button>
        <Typography variant="body2" sx={{ textAlign: 'center' }}>
          {copy.question}{' '}
          <MuiLink component={Link} to={copy.to} sx={{ fontWeight: 700 }}>
            {copy.link}
          </MuiLink>
        </Typography>
      </Card>
      <MuiLink component={Link} to="/">
        Browse the feed without an account
      </MuiLink>
    </Box>
  );
}
