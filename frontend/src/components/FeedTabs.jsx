import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

const TABS = [
  { value: 'latest', label: 'Latest' },
  { value: 'liked', label: 'Most liked' },
  { value: 'commented', label: 'Most commented' },
];

export function FeedTabs({ value, onChange }) {
  return (
    <ToggleButtonGroup
      exclusive
      fullWidth
      value={value}
      onChange={(_event, next) => next && onChange(next)}
      aria-label="Sort posts"
      sx={{
        p: 0.5,
        bgcolor: 'background.paper',
        border: 1,
        borderColor: 'divider',
        borderRadius: 999,
        '& .MuiToggleButton-root': {
          border: 0,
          borderRadius: '999px !important',
          py: 0.9,
          px: 1,
          lineHeight: 1.3,
          whiteSpace: 'nowrap',
          color: 'text.secondary',
        },
        '& .MuiToggleButton-root.Mui-selected, & .MuiToggleButton-root.Mui-selected:hover': {
          color: '#fff',
          bgcolor: 'secondary.main',
        },
      }}
    >
      {TABS.map((tab) => (
        <ToggleButton key={tab.value} value={tab.value}>
          {tab.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
