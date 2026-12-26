import AddRounded from '@mui/icons-material/AddRounded';
import HomeRounded from '@mui/icons-material/HomeRounded';
import LogoutRounded from '@mui/icons-material/LogoutRounded';
import PersonRounded from '@mui/icons-material/PersonRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Card from '@mui/material/Card';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotify } from '../context/NoticeContext.jsx';
import { brandGradient } from '../theme.js';
import { focusComposer } from './Composer.jsx';
import { Brand } from './Brand.jsx';
import { UserAvatar } from './UserAvatar.jsx';

/** The three places in the app, shared by the phone bar and the desktop menu. */
function useNavItems() {
  const { requireLogin } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return [
    {
      label: 'Feed',
      icon: HomeRounded,
      active: pathname === '/',
      onClick: () => (pathname === '/' ? window.scrollTo({ top: 0, behavior: 'smooth' }) : navigate('/')),
    },
    { label: 'New post', icon: AddRounded, onClick: () => requireLogin(focusComposer) },
    {
      label: 'My posts',
      icon: PersonRounded,
      active: pathname === '/my-posts',
      onClick: () => requireLogin(() => navigate('/my-posts')),
    },
  ];
}

function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const notify = useNotify();
  const handleLogout = () => {
    logout();
    navigate('/');
    notify('You are logged out');
  };

  return (
    <Box
      component="header"
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: 'appBar',
        bgcolor: 'background.paper',
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <Box
        sx={{
          maxWidth: 896,
          mx: 'auto',
          px: 2,
          height: 60,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Link to="/" aria-label="Orbit home" style={{ textDecoration: 'none' }}>
          <Brand />
        </Link>
        {user ? (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography noWrap sx={{ fontWeight: 600, maxWidth: 170 }}>
              {user.username}
            </Typography>
            <UserAvatar username={user.username} size={36} />
            <Tooltip title="Log out">
              <IconButton aria-label="Log out" onClick={handleLogout}>
                <LogoutRounded />
              </IconButton>
            </Tooltip>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button component={Link} to="/login">
              Log in
            </Button>
            <Button component={Link} to="/signup" variant="contained">
              Sign up
            </Button>
          </Box>
        )}
      </Box>
    </Box>
  );
}

function SideNav({ items }) {
  return (
    <Card
      component="nav"
      aria-label="Main"
      sx={{ display: { xs: 'none', md: 'block' }, position: 'sticky', top: 80, p: 1 }}
    >
      {items.map(({ label, icon: Icon, active, onClick }) => (
        <ButtonBase
          key={label}
          onClick={onClick}
          aria-current={active ? 'page' : undefined}
          sx={{
            width: 1,
            justifyContent: 'flex-start',
            gap: 1.5,
            px: 2,
            py: 1.4,
            borderRadius: 3,
            fontSize: '1rem',
            fontWeight: active ? 700 : 500,
            color: active ? 'primary.main' : 'text.primary',
            bgcolor: active ? 'primary.light' : 'transparent',
            '&:hover, &:focus-visible': { bgcolor: 'primary.light' },
          }}
        >
          <Icon />
          {label}
        </ButtonBase>
      ))}
    </Card>
  );
}

/** Phone navigation: a blue bar whose current item rises above it in a white ring. */
function BottomNav({ items }) {
  return (
    <Box
      component="nav"
      aria-label="Main"
      sx={{
        display: { xs: 'flex', md: 'none' },
        position: 'fixed',
        inset: 'auto 0 0 0',
        zIndex: 'appBar',
        justifyContent: 'space-around',
        background: brandGradient,
        borderRadius: '20px 20px 0 0',
        pb: 'env(safe-area-inset-bottom)',
      }}
    >
      {items.map(({ label, icon: Icon, active, onClick }) => (
        <ButtonBase
          key={label}
          onClick={onClick}
          aria-current={active ? 'page' : undefined}
          sx={{
            flex: 1,
            height: 64,
            flexDirection: 'column',
            justifyContent: 'flex-end',
            pb: 1,
            color: '#fff',
            fontSize: '0.75rem',
            fontWeight: active ? 700 : 500,
            '&:focus-visible': { outline: '2px solid #fff', outlineOffset: -6 },
          }}
        >
          <Box
            sx={{
              display: 'grid',
              placeItems: 'center',
              width: active ? 48 : 30,
              height: active ? 48 : 30,
              borderRadius: '50%',
              border: active ? '4px solid #fff' : 0,
              bgcolor: active ? 'primary.main' : 'transparent',
              transition: 'width .2s, height .2s',
            }}
          >
            <Icon />
          </Box>
          {label}
        </ButtonBase>
      ))}
    </Box>
  );
}

export function AppLayout() {
  const items = useNavItems();
  return (
    <>
      <Header />
      <Box
        sx={{
          maxWidth: 896,
          mx: 'auto',
          px: { xs: 1.5, sm: 2 },
          pt: { xs: 1.5, sm: 2.5 },
          pb: { xs: 14, md: 6 },
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 620px)', md: '220px minmax(0, 620px)' },
          justifyContent: 'center',
          alignItems: 'start',
          gap: 3,
        }}
      >
        <SideNav items={items} />
        <Box component="main">
          <Outlet />
        </Box>
      </Box>
      <BottomNav items={items} />
    </>
  );
}
