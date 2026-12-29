import { Button } from '@mui/material';
import { Link, useLocation, useParams } from 'react-router';
import { auditSchema } from '../api/observability';
import { Failure, Loading, Page, Surface } from '../components/Page';
import { Details } from '../components/admin/Details';
import { UtcDate } from '../components/admin/ReadControls';
import { AuditTarget } from '../components/audit/AuditTarget';
import { useAdminRead } from '../hooks/useAdminRead';

export default function AuditDetailPage() {
  const { id = '' } = useParams();
  const { search } = useLocation();
  const query = useAdminRead(`audit/${id}`, auditSchema);
  return (
    <Page
      eyebrow="Audit history"
      title={`Audit event #${id}`}
      description="Read-only event metadata. Target links may be unavailable after a record is deleted."
      action={
        <Button component={Link} to={`/audit${search}`}>
          Audit history
        </Button>
      }
    >
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <Failure error={query.error} />
      ) : (
        <Surface>
          <Details
            rows={[
              ['Action', query.data.action],
              ['Outcome', query.data.outcome],
              ['Occurred', <UtcDate value={query.data.occurredAt} />],
              ['Target', <AuditTarget event={query.data} />],
              ['Operator object ID', query.data.actorObjectId],
              ['Tenant', query.data.tenantId],
              ['Correlation ID', query.data.correlationId],
            ]}
          />
        </Surface>
      )}
    </Page>
  );
}
