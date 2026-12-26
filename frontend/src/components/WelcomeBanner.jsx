import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router-dom';
import { brandGradient } from '../theme.js';

/** Shown to visitors in place of the post box. */
export function WelcomeBanner() {
  return (
    <Box sx={{ background: brandGradient, color: '#fff', borderRadius: '18px', p: 3 }}>
      <Typography variant="h1">See what everyone is sharing</Typography>
      <Typography sx={{ mt: 0.75, mb: 2.25 }}>
        Create an account to post, like and comment.
      </Typography>
      <Button
        component={Link}
        to="/signup"
        variant="contained"
        sx={{ bgcolor: '#fff', color: 'primary.main', '&:hover': { bgcolor: 'primary.light' } }}
      >
        Create an account
      </Button>
      <Button component={Link} to="/login" sx={{ ml: 1, color: '#fff' }}>
        Log in
      </Button>
    </Box>
  );
}
