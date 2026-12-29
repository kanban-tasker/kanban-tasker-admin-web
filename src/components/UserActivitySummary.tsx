import { Alert, alpha, Box, Button, Stack, Typography } from '@mui/material';
import { establishedDays, type SummaryFilter } from '../features/users/activity';
import type { UsersSummary } from '../api/contracts';

const options = [
  { value: '', label: 'All users', count: 'totalUsers' },
  { value: '7', label: 'Active in last 7 days', count: 'active7Days' },
  { value: '30', label: 'Active in last 30 days', count: 'active30Days' },
  {
    value: 'establishedWeek',
    label: 'Established accounts active in 7 days',
    count: 'establishedActive7Days',
  },
  {
    value: 'establishedMonth',
    label: 'Established accounts active in 30 days',
    count: 'establishedActive30Days',
  },
] as const;

export function UserActivitySummary({
  value,
  onChange,
  summary,
  pending,
  unavailable,
}: {
  value: SummaryFilter;
  onChange: (value: SummaryFilter) => void;
  summary?: UsersSummary;
  pending: boolean;
  unavailable: boolean;
}) {
  const days = establishedDays(value);
  return (
    <Stack spacing={1.25} sx={{ minWidth: 0, containerType: 'inline-size' }}>
      <Box
        role="group"
        aria-label="User activity filter"
        sx={{
          display: 'grid',
          gridTemplateColumns: '0.8fr 1fr 1fr 1.35fr 1.35fr',
          gap: 1,
          '@container (max-width: 675px)': {
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            '& > button:first-of-type': {
              gridColumn: '1 / -1',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            },
          },
        }}
      >
        {options.map((option) => {
          const count = unavailable
            ? 'Unavailable'
            : pending || !summary
              ? 'Loading…'
              : summary[option.count].toLocaleString();
          const selected = value === option.value;
          return (
            <Button
              key={option.value}
              variant="outlined"
              aria-pressed={selected}
              onClick={() => onChange(option.value)}
              sx={{
                alignItems: 'flex-start',
                flexDirection: 'column-reverse',
                justifyContent: 'flex-end',
                gap: 0.5,
                textAlign: 'left',
                minWidth: 0,
                px: { xs: 1.25, sm: 1.75 },
                py: 1.25,
                fontSize: 12,
                lineHeight: 1.4,
                overflowWrap: 'anywhere',
                color: selected ? 'primary.main' : 'text.secondary',
                borderColor: selected ? 'primary.main' : 'divider',
                bgcolor: selected ? (theme) => alpha(theme.palette.primary.main, 0.08) : undefined,
                '&:hover': { borderColor: 'primary.main' },
              }}
            >
              <span>{option.label}</span>
              <Box
                component="span"
                sx={{
                  fontVariantNumeric: 'tabular-nums',
                  fontSize: pending || unavailable ? 13 : 21,
                  lineHeight: '26px',
                  fontWeight: 650,
                  color: selected ? 'primary.main' : 'text.primary',
                }}
              >
                {count}
              </Box>
            </Button>
          );
        })}
      </Box>
      <Typography variant="caption" color="textSecondary">
        Directory-wide counts · Based on last seen
        {summary && !unavailable && (
          <>
            {' '}
            · Updated{' '}
            <time dateTime={summary.calculatedAt}>
              {new Date(summary.calculatedAt).toLocaleString()}
            </time>
          </>
        )}
        {days &&
          `. Accounts created over ${days} days ago and seen within the last ${days} days. Background activity may contribute.`}
      </Typography>
      {unavailable && (
        <Alert severity="warning">
          Counts are unavailable. You can still filter and search users.
        </Alert>
      )}
    </Stack>
  );
}
