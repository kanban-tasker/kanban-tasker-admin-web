import { alpha, Box, ButtonBase, Stack, Typography } from '@mui/material';
import { Link } from 'react-router';
import type { z } from 'zod';
import type { overviewSchema } from '../../api/observability';
import { UtcDate } from '../admin/ReadControls';
import { Surface } from '../Page';

type Overview = z.infer<typeof overviewSchema>;

const comparisons = [
  {
    title: 'Active users',
    detail: 'Based on last seen',
    week: ['active7Days', 'Active in last 7 days', '?activeWithinDays=7'],
    month: ['active30Days', 'Active in last 30 days', '?activeWithinDays=30'],
  },
  {
    title: 'Established and active',
    detail: 'Joined before the selected period',
    week: [
      'establishedActive7Days',
      'Established accounts active in 7 days',
      '?activeWithinDays=7&createdMoreThanDays=7',
    ],
    month: [
      'establishedActive30Days',
      'Established accounts active in 30 days',
      '?activeWithinDays=30&createdMoreThanDays=30',
    ],
  },
  {
    title: 'New accounts',
    detail: 'Based on signup date',
    week: ['registered7Days', 'Registered in 7 days', '?createdWithinDays=7'],
    month: ['registered30Days', 'New accounts in last 30 days', '?createdWithinDays=30'],
  },
] as const;

export function UserActivity({ data }: { data: Overview }) {
  return (
    <Surface>
      <Stack sx={{ p: { xs: 2, sm: 2.5 }, gap: 0.5 }}>
        <Typography variant="h6" component="h2">
          User activity
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Compare the last 7 and 30 days as a share of all users.
        </Typography>
      </Stack>
      {comparisons.map(({ title, detail, week, month }) => (
        <Box
          key={title}
          sx={{
            display: 'grid',
            alignItems: 'center',
            gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, .95fr) minmax(0, 1.1fr)' },
            columnGap: 1,
            rowGap: 0.75,
            borderTop: 1,
            borderColor: 'divider',
            p: { xs: 2, sm: 2.5 },
            py: { sm: 2 },
          }}
        >
          <Box>
            <Typography sx={{ fontWeight: 610 }}>{title}</Typography>
            <Typography variant="caption" color="textSecondary">
              {detail}
            </Typography>
          </Box>
          <Stack>
            {[week, month].map(([key, label, query], index) => {
              const count = data[key];
              const share = data.totalUsers > 0 ? Math.min(count / data.totalUsers, 1) : 0;
              return (
                <ButtonBase
                  component={Link}
                  key={key}
                  to={'/users' + query}
                  aria-label={label + ' ' + count.toLocaleString()}
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: '53px minmax(20px,1fr) minmax(32px, auto)',
                    gap: 1.25,
                    borderRadius: '6px',
                    px: 0.75,
                    minHeight: { xs: 38, sm: 32 },
                    '&:hover': { bgcolor: 'action.hover', color: 'primary.main' },
                  }}
                >
                  <Typography variant="caption" color="textSecondary" sx={{ textAlign: 'left' }}>
                    {index === 0 ? '7 days' : '30 days'}
                  </Typography>
                  <Box
                    sx={{
                      height: 7,
                      borderRadius: 4,
                      bgcolor: (theme) => alpha(theme.palette.text.secondary, 0.12),
                    }}
                  >
                    <Box
                      sx={{
                        height: '100%',
                        width: share * 100 + '%',
                        borderRadius: 4,
                        bgcolor: index === 0 ? 'primary.main' : 'success.main',
                      }}
                    />
                  </Box>
                  <Typography variant="body2" sx={{ fontWeight: 650, textAlign: 'right' }}>
                    {count.toLocaleString()}
                  </Typography>
                </ButtonBase>
              );
            })}
          </Stack>
        </Box>
      ))}
      <Typography
        component="p"
        variant="caption"
        color="textSecondary"
        sx={{ px: 2.5, py: 1.5, borderTop: 1, borderColor: 'divider' }}
      >
        Calculated <UtcDate value={data.calculatedAt} />
      </Typography>
    </Surface>
  );
}
