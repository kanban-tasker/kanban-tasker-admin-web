import { Navigate, useSearchParams } from 'react-router';
import { auditSchema, readPageSchema } from '../api/observability';
import { Empty, Failure, Loading, Page, Surface } from '../components/Page';
import { FilterForm, type FilterField } from '../components/admin/FilterForm';
import { ReadPagination, RefreshButton } from '../components/admin/ReadControls';
import { AuditTable } from '../components/audit/AuditTable';
import { readQuery, useAdminRead, useReadFilters } from '../hooks/useAdminRead';

const fields: FilterField[] = [
  { key: 'from', label: 'From (UTC)', type: 'datetime-local' },
  { key: 'to', label: 'Through (UTC)', type: 'datetime-local' },
  { key: 'action', label: 'Exact action' },
  {
    key: 'status',
    label: 'Outcome',
    options: ['succeeded', 'not-found', 'invalid-request', 'unavailable', 'failed', 'canceled'],
  },
  { key: 'actorObjectId', label: 'Operator object ID' },
  {
    key: 'targetType',
    label: 'Target type',
    options: [
      'user',
      'announcement',
      'feedback',
      'feedback-attachment',
      'audit',
      'reminders',
      'push-deliveries',
      'exports',
      'attachment-cleanup',
    ],
  },
  { key: 'targetKey', label: 'Exact target ID' },
  { key: 'correlationId', label: 'Correlation ID', maxLength: 160 },
];

export default function AuditPage() {
  const [params] = useSearchParams();
  if (!params.has('range')) {
    const next = new URLSearchParams(params);
    next.set('range', 'custom');
    if (!next.has('from')) next.set('from', new Date(Date.now() - 7 * 86400000).toISOString());
    return <Navigate replace to={`/audit?${next}`} />;
  }
  return <AuditResults />;
}

function AuditResults() {
  const filters = useReadFilters();
  const query = useAdminRead(
    'audit' + readQuery(filters.params, [...fields.map((field) => field.key), 'cursor']),
    readPageSchema(auditSchema),
  );
  return (
    <Page
      eyebrow="Accountability"
      title="Audit history"
      description="Administrative reads and changes. Clear the date filters to inspect all retained history."
      action={<RefreshButton busy={query.isFetching} onClick={() => void query.refetch()} />}
    >
      <Surface>
        <FilterForm fields={fields} params={filters.params} onApply={filters.apply} />
        {query.isPending ? (
          <Loading />
        ) : query.isError ? (
          <Failure error={query.error} />
        ) : (
          <>
            {query.data.items.length ? (
              <AuditTable items={query.data.items} />
            ) : (
              <Empty message="No audit events match these filters." />
            )}
            <ReadPagination
              count={query.data.items.length}
              total={query.data.totalCount}
              cursor={filters.params.get('cursor')}
              next={query.data.nextCursor}
              onChange={filters.page}
            />
          </>
        )}
      </Surface>
    </Page>
  );
}
