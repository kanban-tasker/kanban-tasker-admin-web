import { Box, CardActionArea, Stack, Typography } from '@mui/material';
import ChevronRight from '@mui/icons-material/ChevronRight';
import { Link } from 'react-router';
import type { OperationsSummary } from '../../api/adminServices';
import { queryString } from '../../api/client';
import { UtcDate } from '../admin/ReadControls';
import { Surface } from '../Page';

const labels: Record<string, string> = {
  reminders: 'Reminders',
  exports: 'Workspace exports',
  'attachment-cleanup': 'Attachment cleanup',
};

export function OperationsAttention({ summary }: { summary: OperationsSummary }) {
  const push = summary.pushFailures;
  const rows = [
    ...summary.jobs.map((job) => ({
      to: '/operations/' + job.kind + '?attentionOnly=true',
      label: labels[job.kind] ?? job.kind,
      detail:
        job.failed +
        ' failed · ' +
        job.overdue +
        ' overdue · ' +
        job.expiredLeases +
        ' expired leases',
      count: job.total,
    })),
    {
      to:
        '/operations/push-deliveries' +
        queryString({ attentionOnly: 'true', from: push.from, to: push.to }),
      label: 'Push failures · 24 hours',
      detail: 'Historical delivery attempts',
      count: push.count,
    },
  ];
  return (
    <Surface>
      <Stack sx={{ p: { xs: 2, sm: 2.5 }, gap: 0.5 }}>
        <Typography variant="h6" component="h2">
          Operations to review
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Pending issues and failed push attempts.
        </Typography>
      </Stack>
      {rows.map(({ to, label, detail, count }) => (
        <CardActionArea
          key={to}
          component={Link}
          to={to}
          sx={{
            display: 'flex',
            borderRadius: 0,
            alignItems: 'center',
            borderTop: 1,
            borderColor: 'divider',
            gap: 1,
            px: { xs: 2, sm: 2.5 },
            py: 1.6,
            minHeight: 73,
          }}
        >
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography sx={{ fontWeight: 600 }}>{label}</Typography>
            <Typography variant="caption" color="textSecondary">
              {detail}
            </Typography>
          </Box>
          <Typography sx={{ fontWeight: 680, color: count ? 'warning.main' : 'text.secondary' }}>
            {count.toLocaleString()}
          </Typography>
          <ChevronRight fontSize="small" color="action" />
        </CardActionArea>
      ))}
      <Typography
        component="p"
        variant="caption"
        color="textSecondary"
        sx={{ px: 2.5, py: 1.5, borderTop: 1, borderColor: 'divider' }}
      >
        Assessed <UtcDate value={summary.assessedAt} />
      </Typography>
    </Surface>
  );
}
