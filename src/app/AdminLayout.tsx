import ChevronRight from '@mui/icons-material/ChevronRight';
import Close from '@mui/icons-material/Close';
import ShieldOutlined from '@mui/icons-material/ShieldOutlined';
import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlined from '@mui/icons-material/LightModeOutlined';
import Contrast from '@mui/icons-material/Contrast';
import ViewSidebarOutlined from '@mui/icons-material/ViewSidebarOutlined';
import CampaignOutlined from '@mui/icons-material/CampaignOutlined';
import FeedbackOutlined from '@mui/icons-material/FeedbackOutlined';
import Logout from '@mui/icons-material/Logout';
import Menu from '@mui/icons-material/Menu';
import PeopleOutlined from '@mui/icons-material/PeopleOutlined';
import DashboardOutlined from '@mui/icons-material/DashboardOutlined';
import HistoryOutlined from '@mui/icons-material/HistoryOutlined';
import MonitorHeartOutlined from '@mui/icons-material/MonitorHeartOutlined';
import DnsOutlined from '@mui/icons-material/DnsOutlined';
import {
  Box,
  Button,
  Chip,
  Tooltip,
  Drawer,
  IconButton,
  MenuItem,
  Select,
  Stack,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { signOut } from '../auth/auth';
import { Failure } from '../components/Page';
import { BrandLogo } from '../components/BrandLogo';
import { config } from '../config/runtime';
import { queryClient } from './queryClient';
import { useThemeMode } from './ThemeProvider';
import { readPreference, savePreference } from './preferences';

const links = [
  { to: '/overview', label: 'Overview', icon: DashboardOutlined },
  { to: '/feedback', label: 'Feedback', icon: FeedbackOutlined },
  { to: '/announcements', label: 'Announcements', icon: CampaignOutlined },
  { to: '/users', label: 'Users', icon: PeopleOutlined },
  { to: '/operations', label: 'Operations', icon: MonitorHeartOutlined },
  { to: '/system', label: 'System status', icon: DnsOutlined },
  { to: '/audit', label: 'Audit history', icon: HistoryOutlined },
];

export function AdminLayout() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<unknown>();
  const { mode, setMode } = useThemeMode();
  const logout = async () => {
    queryClient.clear();
    try {
      await signOut();
    } catch (e) {
      setError(e);
    }
  };
  const { pathname } = useLocation();
  const [compact, setCompact] = useState(
    () => readPreference('kanban-admin:compact-nav') === 'true',
  );
  const active = links.find(({ to }) => pathname.split('/')[1] === to.slice(1));
  const width = compact ? 72 : 236;
  const sidebar = (rail: boolean, mobile = false) => (
    <Stack sx={{ height: '100%', minHeight: 0 }}>
      <Stack
        direction="row"
        sx={{
          alignItems: 'center',
          gap: 1,
          minHeight: 64,
          px: rail ? 0 : 2,
          justifyContent: rail ? 'center' : 'start',
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <BrandLogo decorative size={42} />
        {!rail && (
          <Box sx={{ flex: 1 }}>
            <Typography sx={{ fontWeight: 700, letterSpacing: '-.02em' }}>Kanban Tasker</Typography>
            <Typography component="div" variant="caption" color="textSecondary">
              Administration
            </Typography>
          </Box>
        )}
        {mobile && (
          <IconButton aria-label="Close navigation" onClick={() => setOpen(false)}>
            <Close fontSize="small" />
          </IconButton>
        )}
      </Stack>
      <Box
        component="nav"
        aria-label="Main navigation"
        sx={{ flex: 1, minHeight: 0, overflowY: 'auto', p: 1.5 }}
      >
        {links.map(({ to, label, icon: Icon }, index) => (
          <Box key={to}>
            {index === 1 || index === 4 ? (
              rail ? (
                <Box sx={{ my: 1.5, borderTop: 1, borderColor: 'divider' }} />
              ) : (
                <Typography
                  variant="overline"
                  color="textSecondary"
                  component="h2"
                  sx={{ pl: 1.5, mt: 2.75, mb: 0.75 }}
                >
                  {index === 1 ? 'Customer support' : 'Monitoring'}
                </Typography>
              )
            ) : null}
            <Tooltip title={rail ? label : ''} placement="right">
              <Box
                component={NavLink}
                to={to}
                aria-label={label}
                onClick={() => setOpen(false)}
                sx={{
                  display: 'flex',
                  gap: 1.4,
                  alignItems: 'center',
                  justifyContent: rail ? 'center' : 'start',
                  textDecoration: 'none',
                  px: rail ? 0 : 1.5,
                  minHeight: 42,
                  mb: 0.375,
                  borderRadius: '8px',
                  fontSize: 14,
                  fontWeight: 500,
                  color: 'text.secondary',
                  '&:hover': { bgcolor: 'action.hover', color: 'text.primary' },
                  '&.active': {
                    bgcolor: 'action.selected',
                    color: 'primary.main',
                    fontWeight: 640,
                  },
                }}
              >
                <Icon fontSize="small" />
                {!rail && label}
              </Box>
            </Tooltip>
          </Box>
        ))}
      </Box>
      <Stack
        direction="row"
        sx={{
          alignItems: 'center',
          justifyContent: rail ? 'center' : 'start',
          gap: 1.25,
          borderTop: 1,
          borderColor: 'divider',
          color: 'text.secondary',
          p: 2.25,
        }}
      >
        <ShieldOutlined fontSize="small" />
        {!rail && (
          <Typography variant="body2">
            {config.authMode === 'local-dev' ? 'Local development' : 'Private admin access'}
          </Typography>
        )}
      </Stack>
    </Stack>
  );
  return (
    <Box sx={{ display: 'flex', minHeight: '100dvh' }}>
      <Box
        component="a"
        href="#main-content"
        sx={{
          position: 'fixed',
          top: 8,
          clipPath: 'inset(50%)',
          left: 12,
          p: 1.5,
          zIndex: 1400,
          bgcolor: 'background.paper',
          '&:focus': { clipPath: 'none' },
        }}
      >
        Skip to content
      </Box>
      <Box
        component="aside"
        sx={{
          width,
          display: { xs: 'none', md: 'block' },
          borderRight: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
          position: 'fixed',
          inset: '0 auto 0 0',
        }}
      >
        {sidebar(compact)}
      </Box>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        slotProps={{ paper: { sx: { width: 270, maxWidth: '90vw' } } }}
      >
        {sidebar(false, true)}
      </Drawer>
      <Box
        sx={{
          ml: { md: width + 'px' },
          width: { xs: '100%', md: 'calc(100% - ' + width + 'px)' },
          minWidth: 0,
        }}
      >
        <Box
          component="header"
          sx={{
            display: 'flex',
            gap: { xs: 0.75, sm: 1.5 },
            alignItems: 'center',
            px: { xs: 1.25, sm: 3, lg: 3.5 },
            minHeight: { xs: 56, md: 64 },
            borderBottom: 1,
            borderColor: 'divider',
            bgcolor: 'background.paper',
            position: 'sticky',
            top: 0,
            zIndex: 'appBar',
          }}
        >
          <IconButton
            aria-label="Open navigation"
            aria-expanded={open}
            onClick={() => setOpen(true)}
            sx={{ display: { md: 'none' } }}
          >
            <Menu fontSize="small" />
          </IconButton>
          <Tooltip title={compact ? 'Expand navigation' : 'Collapse navigation'}>
            <IconButton
              aria-label={compact ? 'Expand navigation' : 'Collapse navigation'}
              onClick={() => {
                savePreference('kanban-admin:compact-nav', String(!compact));
                setCompact(!compact);
              }}
              sx={{ display: { xs: 'none', md: 'inline-flex' }, ml: -1 }}
            >
              <ViewSidebarOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
          <Stack
            direction="row"
            sx={{ flex: 1, minWidth: 0, alignItems: 'center', gap: 1, color: 'text.secondary' }}
          >
            <Typography variant="body2" sx={{ display: { xs: 'none', sm: 'block' } }}>
              Administration
            </Typography>
            <ChevronRight sx={{ fontSize: 16, display: { xs: 'none', sm: 'block' } }} />
            <Typography
              variant="body2"
              color="textPrimary"
              noWrap
              sx={{ fontWeight: 620, display: { xs: 'none', sm: 'block' } }}
            >
              {active?.label}
            </Typography>
          </Stack>
          <Chip
            size="small"
            label={config.environment}
            color={config.environment === 'Production' ? 'warning' : 'default'}
            variant="outlined"
          />
          <Select
            size="small"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            inputProps={{ 'aria-label': 'Color theme' }}
            sx={{
              height: 34,
              '& .MuiSelect-select': { display: 'flex', gap: 1, alignItems: 'center', pl: 1.2 },
              '& .MuiSvgIcon-root': { fontSize: 18 },
            }}
          >
            {(['light', 'dark', 'system'] as const).map((x) => {
              const Icon =
                x === 'system' ? Contrast : x === 'dark' ? DarkModeOutlined : LightModeOutlined;
              return (
                <MenuItem key={x} value={x} sx={{ gap: 1 }}>
                  <Icon fontSize="small" />
                  {x[0].toUpperCase() + x.slice(1)}
                </MenuItem>
              );
            })}
          </Select>
          {config.authMode !== 'local-dev' && (
            <Button
              aria-label="Sign out"
              color="inherit"
              onClick={() => void logout()}
              sx={{ minWidth: 36, px: 0.75, gap: 0.75 }}
            >
              <Logout fontSize="small" />
              <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>
                Sign out
              </Box>
            </Button>
          )}
        </Box>
        <Box
          component="main"
          id="main-content"
          tabIndex={-1}
          sx={{ p: { xs: 2, sm: 3, lg: 3.5 }, maxWidth: 1600, mx: 'auto', outline: 'none' }}
        >
          {Boolean(error) && <Failure error={error} />}
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
