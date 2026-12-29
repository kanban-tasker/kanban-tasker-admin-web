import { ResponsiveTable } from '../ResponsiveTable';
import { Button, Chip, TableCell, TableRow } from '@mui/material';
import { Link, useLocation } from 'react-router';
import type { AuditEvent } from '../../api/observability';
import { UtcDate } from '../admin/ReadControls';
import { AuditTarget } from './AuditTarget';

export function AuditTable({ items }: { items: AuditEvent[] }) {
  const { search } = useLocation();
  return (
    <ResponsiveTable
      label="Audit history"
      headings={['Time (UTC)', 'Action', 'Outcome', 'Target', 'Operator', '']}
    >
      {items.map((event) => (
        <TableRow key={event.id} hover>
          <TableCell>
            <UtcDate value={event.occurredAt} />
          </TableCell>
          <TableCell sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{event.action}</TableCell>
          <TableCell>
            <Chip
              size="small"
              variant="outlined"
              color={
                event.outcome === 'succeeded'
                  ? 'success'
                  : event.outcome === 'failed'
                    ? 'error'
                    : 'default'
              }
              label={event.outcome}
            />
          </TableCell>
          <TableCell>
            <AuditTarget event={event} />
          </TableCell>
          <TableCell sx={{ maxWidth: 220, overflowWrap: 'anywhere' }}>
            {event.actorObjectId}
          </TableCell>
          <TableCell>
            <Button component={Link} to={`/audit/${event.id}${search}`}>
              Details
            </Button>
          </TableCell>
        </TableRow>
      ))}
    </ResponsiveTable>
  );
}
