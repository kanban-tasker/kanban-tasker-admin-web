import { Link as MuiLink, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { Operation } from '../../api/observability';
import {
  attemptProviderLabel,
  deliveryGuidance,
  deliveryReason,
  deliveryStatus,
} from '../../features/operations/delivery';
import { Details } from '../admin/Details';
import { UtcDate } from '../admin/ReadControls';

export function DeliveryDetails({ item }: { item: Operation }) {
  const isPush = item.kind === 'push-deliveries';
  const reason = deliveryReason(item.errorCode);
  const guidance = deliveryGuidance(reason?.code);
  const rows: [string, ReactNode][] = [
    [isPush ? 'Outcome' : 'Reminder status', deliveryStatus(item.status)],
  ];
  if (isPush) rows.push(['Provider', attemptProviderLabel(item)]);
  if (reason) {
    rows.push([
      'Reason',
      <>
        {reason.label}
        <Typography
          component="code"
          variant="caption"
          color="textSecondary"
          sx={{ display: 'block' }}
        >
          {reason.code}
        </Typography>
      </>,
    ]);
  }
  if (guidance) rows.push(['What to check', guidance]);
  if (isPush && item.status === 'rejected') {
    rows.push([
      'Effect',
      'The provider rejected this message. The service kept the registration and stopped retrying this message for that device.',
    ]);
  }
  if (item.status === 'delivered') {
    rows.push([
      'Confirmation',
      isPush
        ? 'The provider accepted this push. Device receipt is unknown.'
        : 'At least one provider accepted the reminder. Other attempts may have failed. Device receipt is unknown.',
    ]);
  }
  rows.push(
    ['Attention', item.attentionReason?.replaceAll('_', ' ') ?? 'None'],
    [
      'User',
      item.userProfileId ? (
        <MuiLink
          component={Link}
          to={`/users/${item.userProfileId}`}
          aria-label={`User #${item.userProfileId}`}
        >
          #{item.userProfileId}
        </MuiLink>
      ) : null,
    ],
  );
  if (isPush) {
    rows.push([
      'Reminder ID',
      item.reminderId ? (
        <MuiLink
          component={Link}
          to={`/operations/reminders/${item.reminderId}`}
          aria-label={`Reminder #${item.reminderId}`}
        >
          #{item.reminderId}
        </MuiLink>
      ) : null,
    ]);
  } else {
    if (item.userProfileId) {
      rows.push([
        'Push history',
        <MuiLink
          component={Link}
          to={`/operations/push-deliveries?attentionOnly=false&userProfileId=${item.userProfileId}`}
        >
          All attempts for user #{item.userProfileId}
        </MuiLink>,
      ]);
    }
    rows.push(
      ['Workspace ID', item.workspaceId],
      ['Task ID', item.taskId],
      ['Retries scheduled', item.attemptCount],
      ['Scheduled', <UtcDate value={item.scheduledAt} />],
      ['Next attempt', <UtcDate value={item.nextAttemptAt} />],
      ['Lease expiry', <UtcDate value={item.lockedUntil} />],
      ['Completed', <UtcDate value={item.completedAt} />],
      ['Canceled', <UtcDate value={item.canceledAt} />],
      ['Updated', <UtcDate value={item.updatedAt} />],
    );
  }
  rows.push(
    [isPush ? 'Attempted' : 'Created', <UtcDate value={item.createdAt} />],
    ['Assessed', <UtcDate value={item.assessedAt} />],
  );
  return <Details rows={rows} />;
}
