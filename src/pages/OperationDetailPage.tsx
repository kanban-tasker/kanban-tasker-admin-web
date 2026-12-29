import { Button, Link as MuiLink } from '@mui/material';
import { Link, useLocation, useParams } from 'react-router';
import { operationSchema } from '../api/observability';
import { Failure, Loading, Page, Surface } from '../components/Page';
import { Details } from '../components/admin/Details';
import { UtcDate } from '../components/admin/ReadControls';
import { DeliveryDetails } from '../components/operations/DeliveryDetails';
import { useAdminRead } from '../hooks/useAdminRead';

export default function OperationDetailPage() {
  const { kind = '', id = '' } = useParams();
  const { search } = useLocation();
  const query = useAdminRead(
    `operations/${encodeURIComponent(kind)}/${encodeURIComponent(id)}`,
    operationSchema,
  );
  const item = query.data;
  return (
    <Page
      eyebrow="Read-only operation"
      title="Operation details"
      description={`Record #${id}`}
      action={
        <Button component={Link} to={`/operations/${kind}${search}`}>
          Back to operations
        </Button>
      }
    >
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <Failure error={query.error} />
      ) : (
        item && (
          <Surface>
            {item.kind === 'push-deliveries' || item.kind === 'reminders' ? (
              <DeliveryDetails item={item} />
            ) : (
              <Details
                rows={[
                  ['Status / outcome', item.status],
                  ['Attention', item.attentionReason ?? 'None'],
                  ['Assessed', <UtcDate value={item.assessedAt} />],
                  [
                    'User',
                    item.userProfileId ? (
                      <MuiLink component={Link} to={`/users/${item.userProfileId}`}>
                        #{item.userProfileId}
                      </MuiLink>
                    ) : null,
                  ],
                  ['Workspace ID', item.workspaceId],
                  ['Task ID', item.taskId],
                  ['Attachment ID', item.attachmentId],
                  ['Attempts', item.attemptCount ?? 'Individual attempt'],
                  ['Created', <UtcDate value={item.createdAt} />],
                  ['Updated', <UtcDate value={item.updatedAt} />],
                  ['Scheduled', <UtcDate value={item.scheduledAt} />],
                  ['Next attempt', <UtcDate value={item.nextAttemptAt} />],
                  ['Lease expiry', <UtcDate value={item.lockedUntil} />],
                  ['Completed / delivered', <UtcDate value={item.completedAt} />],
                  ['Canceled', <UtcDate value={item.canceledAt} />],
                  ['Expires', <UtcDate value={item.expiresAt} />],
                  ['Error code', item.errorCode],
                  ['Cleanup reason', item.reason],
                ]}
              />
            )}
          </Surface>
        )
      )}
    </Page>
  );
}
