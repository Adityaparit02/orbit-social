import Avatar from '@mui/material/Avatar';

const COLORS = ['#1b62e8', '#c8430f', '#0b7a63', '#8a3ab9', '#b3245a', '#3f5bd9', '#8a5a00'];

/** Initial on a colour that always stays the same for the same username. */
export function UserAvatar({ username, size = 42 }) {
  const hash = [...username].reduce((total, letter) => (total * 31 + letter.charCodeAt(0)) % 9973, 0);
  return (
    <Avatar
      aria-hidden
      sx={{
        width: size,
        height: size,
        fontSize: size * 0.42,
        fontWeight: 700,
        color: '#fff',
        bgcolor: COLORS[hash % COLORS.length],
      }}
    >
      {username[0].toUpperCase()}
    </Avatar>
  );
}
