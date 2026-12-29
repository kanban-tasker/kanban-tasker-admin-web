import { ResponsiveTable } from '../ResponsiveTable';
import { Button, Chip, Link as MuiLink, TableCell, TableRow, Typography } from '@mui/material';
import { Link, useLocation } from 'react-router';
import type { Operation } from '../../api/observability';
import { UtcDate } from '../admin/ReadControls';
import {
  attemptProviderLabel,
  deliveryReason,
  deliveryStatus,
} from '../../features/operations/delivery';
import type { OperationKind } from './model';

export function OperationsTable({ kind, items }: { kind: OperationKind; items: Operation[] }) {
  const { search } = useLocation();
  const isPush = kind === 'push-deliveries';
  const isReminder = kind === 'reminders';
  return (
    <ResponsiveTable
      label="Operations"
      headings={
        isPush
          ? ['Record', 'Provider', 'Outcome', 'Reason', 'Reminder', 'Created (UTC)', '']
          : [
              'Record',
              'Status / outcome',
              'Attention',
              isReminder ? 'Retries' : 'Attempts',
              'Created (UTC)',
              'Next attempt (UTC)',
              '',
            ]
      }
    >
      {items.map((item) => (
        <TableRow key={item.id} hover>
          <TableCell sx={{ maxWidth: 220, overflowWrap: 'anywhere' }}>
            <Typography variant="body2">#{item.id}</Typography>
            {item.userProfileId && (
              <Button component={Link} to={`/users/${item.userProfileId}`}>
                User #{item.userProfileId}
              </Button>
            )}
          </TableCell>
          {isPush ? (
            <>
              <TableCell>{attemptProviderLabel(item) ?? '—'}</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>{deliveryStatus(item.status)}</TableCell>
              <TableCell>{deliveryReason(item.errorCode)?.label ?? '—'}</TableCell>
              <TableCell>
                {item.reminderId ? (
                  <MuiLink
                    component={Link}
                    to={`/operations/reminders/${item.reminderId}`}
                    aria-label={`Reminder #${item.reminderId}`}
                  >
                    #{item.reminderId}
                  </MuiLink>
                ) : (
                  '—'
                )}
              </TableCell>
            </>
          ) : (
            <>
              <TableCell sx={{ fontWeight: 600 }}>
                {isReminder ? deliveryStatus(item.status) : item.status.replaceAll('_', ' ')}
                {isReminder && item.errorCode && (
                  <Typography component="div" variant="caption" color="textSecondary">
                    {deliveryReason(item.errorCode)?.label}
                  </Typography>
                )}
              </TableCell>
              <TableCell>
                {item.attentionReason ? (
                  <Chip
                    size="small"
                    color="warning"
                    variant="outlined"
                    label={item.attentionReason.replaceAll('_', ' ')}
                  />
                ) : (
                  '—'
                )}
              </TableCell>
              <TableCell>{item.attemptCount ?? '—'}</TableCell>
            </>
          )}
          <TableCell>
            <UtcDate value={item.createdAt} />
          </TableCell>
          {!isPush && (
            <TableCell>
              <UtcDate value={item.nextAttemptAt} />
            </TableCell>
          )}
          <TableCell>
            <Button component={Link} to={`/operations/${item.kind}/${item.id}${search}`}>
              Details
            </Button>
          </TableCell>
        </TableRow>
      ))}
    </ResponsiveTable>
  );
}
