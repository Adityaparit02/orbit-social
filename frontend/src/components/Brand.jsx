import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

export function Brand({ color = 'primary.main' }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Box component="img" src="/favicon.svg" alt="" sx={{ width: 34, height: 34 }} />
      <Typography
        component="span"
        sx={{ fontSize: '1.3rem', fontWeight: 800, letterSpacing: '-0.02em', color }}
      >
        Orbit
      </Typography>
    </Box>
  );
}
