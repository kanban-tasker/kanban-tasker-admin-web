import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import { Box, Button, ButtonBase, Typography, useMediaQuery } from '@mui/material';
import { useState } from 'react';
import type { UsersSummary } from '../../api/contracts';
import {
  activityPlatformName,
  mcpExplanation,
  platformName,
  platforms,
  type PlatformFilter,
} from '../../features/users/platforms';

const allMetrics = [
  { key: 'signupPlatform', name: 'Sign-up', count: 'signupCount' },
  { key: 'lastSignInPlatform', name: 'Last sign-in', count: 'lastSignInCount' },
  { key: 'lastActivePlatform', name: 'Last active', count: 'lastActiveCount' },
] as const;

type FilterKey = (typeof allMetrics)[number]['key'];

export function PlatformReport({
  summary,
  filters,
  onChange,
}: {
  summary: UsersSummary;
  filters: Record<FilterKey, PlatformFilter>;
  onChange: (key: FilterKey, value: PlatformFilter) => void;
}) {
  const wide = useMediaQuery('(min-width: 1200px)');
  const [expanded, setExpanded] = useState<boolean | null>(null);
  const open = expanded ?? wide;
  const hasActivity = summary.platformCounts?.some((row) => row.lastActiveCount !== undefined);
  const metrics = allMetrics.filter(({ key }) => hasActivity || key !== 'lastActivePlatform');
  const active = metrics
    .filter(({ key }) => filters[key])
    .map(
      ({ key, name }) =>
        name +
        ' · ' +
        (key === 'lastActivePlatform'
          ? activityPlatformName(filters[key])
          : platformName(filters[key])),
    );

  return (
    <Box sx={{ mt: 1.5, borderBlock: '1px solid', borderColor: 'divider' }}>
      <Button
        aria-controls="platform-report"
        aria-expanded={open}
        onClick={() => setExpanded(!open)}
        endIcon={open ? <ExpandLess /> : <ExpandMore />}
        sx={{ width: '100%', px: 0.5, py: 1, gap: 1, textAlign: 'left', color: 'text.primary' }}
      >
        <Box component="span" sx={{ flex: 1 }}>
          Platforms
        </Box>
        <Typography component="span" variant="caption" color="primary">
          {active.join(' / ')}
        </Typography>
      </Button>
      <Box id="platform-report" hidden={!open} sx={{ pb: 1.5 }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: '110px repeat(' + platforms.length + ', minmax(0, 1fr))',
            gap: 0.75,
            '& > div': {
              display: 'grid',
              gridTemplateRows: '24px repeat(' + metrics.length + ', 34px)',
              gap: 0.5,
              alignItems: 'center',
              textAlign: 'center',
            },
            '& > div:first-of-type': { textAlign: 'left' },
            '@container (max-width: 780px)': {
              gridTemplateColumns: '1fr',
              '& > div': {
                gridTemplateRows: 'auto',
                gridTemplateColumns: 'repeat(' + (metrics.length + 1) + ', minmax(0, 1fr))',
                minHeight: 38,
                textAlign: 'left',
              },
              '& > div:first-of-type > span': { textAlign: 'center' },
            },
          }}
        >
          <Box>
            <span />
            {metrics.map(({ key, name }) => (
              <Typography key={key} component="span" variant="body2" sx={{ fontWeight: 600 }}>
                {name}
              </Typography>
            ))}
          </Box>
          {platforms.map(({ id, label }) => {
            const row = summary.platformCounts?.find((item) => item.platform === id);
            return (
              <Box key={id}>
                <Typography
                  component="span"
                  variant="caption"
                  color="textSecondary"
                  sx={{ fontWeight: 600 }}
                >
                  {label}
                </Typography>
                {metrics.map(({ key, name, count }) => {
                  const selected = filters[key] === id;
                  const value = row?.[count];
                  return (
                    <ButtonBase
                      key={key}
                      aria-label={
                        name +
                        ' platform, ' +
                        label +
                        ', ' +
                        (value?.toLocaleString() ?? 'count unavailable')
                      }
                      aria-pressed={selected}
                      onClick={() => onChange(key, id)}
                      sx={{
                        height: '100%',
                        minWidth: 0,
                        borderRadius: '6px',
                        fontSize: 13,
                        fontWeight: 650,
                        bgcolor: selected ? 'primary.main' : 'action.hover',
                        color: selected ? 'primary.contrastText' : 'text.primary',
                        '&.Mui-focusVisible': { outlineOffset: 1 },
                        '&:hover': {
                          boxShadow: (theme) => 'inset 0 0 0 1px ' + theme.palette.primary.main,
                        },
                      }}
                    >
                      {value?.toLocaleString() ?? '—'}
                    </ButtonBase>
                  );
                })}
              </Box>
            );
          })}
        </Box>
        <Typography component="p" variant="caption" color="textSecondary" sx={{ mt: 1.25 }}>
          Select a directory-wide count to filter users.{' '}
          {hasActivity &&
            'Last active shows the latest identified sign-in or sampled workspace activity. Device switches may take a few minutes to appear. '}
          Apple groups older clients that didn’t distinguish iOS from macOS.{' '}
          {hasActivity
            ? 'MCP means a connection request for sign-up or sign-in, and delegated use for last active.'
            : mcpExplanation}
        </Typography>
      </Box>
    </Box>
  );
}
