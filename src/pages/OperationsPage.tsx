import { Alert, Box, Tab, Tabs, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { Link, Navigate, useParams } from 'react-router';
import { deploymentActivitySchema } from '../api/adminServices';
import { DeploymentActivityPanel } from '../components/operations/DeploymentActivityPanel';
import { operationSchema, readPageSchema } from '../api/observability';
import { Empty, Failure, Loading, Page, Surface } from '../components/Page';
import { FilterForm, type FilterField } from '../components/admin/FilterForm';
import { ReadPagination, RefreshButton } from '../components/admin/ReadControls';
import { OperationsTable } from '../components/operations/OperationsTable';
import { deliveryStatus, providerLabel } from '../features/operations/delivery';
import {
  operationKind,
  operationKinds,
  operationLabels,
  operationStatuses,
  requiresHistory,
  type OperationKind,
} from '../components/operations/model';
import { readQuery, useAdminRead, useReadFilters } from '../hooks/useAdminRead';

export default function OperationsPage() {
  const { kind } = useParams();
  const selected = operationKind(kind);
  return selected ? (
    <OperationsResults key={selected} kind={selected} />
  ) : (
    <Navigate replace to="/operations/reminders" />
  );
}

function OperationsResults({ kind }: { kind: OperationKind }) {
  const filters = useReadFilters();
  const isPush = kind === 'push-deliveries';
  const isDelivery = isPush || kind === 'reminders';
  // Terminal outcomes outside the attention queue need the full history.
  const historyRequired = requiresHistory(kind, filters.params.get('status') ?? '');
  const params = new URLSearchParams(filters.params);
  if (historyRequired) params.set('attentionOnly', 'false');
  const attentionOnly = params.get('attentionOnly') !== 'false';
  const activity = useAdminRead('operations/deployment-activity', deploymentActivitySchema);
  const refresh = () => {
    void activity.refetch();
    void query.refetch();
  };
  const fields: FilterField[] = [
    {
      key: 'status',
      label: isPush ? 'Outcome' : 'Status',
      options: operationStatuses[kind],
      optionLabel: isDelivery ? deliveryStatus : undefined,
    },
    { key: 'recordId', label: 'Exact record ID' },
    ...(kind !== 'attachment-cleanup'
      ? [{ key: 'userProfileId', label: 'User ID', type: 'number' as const }]
      : []),
    ...(isPush
      ? [
          {
            key: 'provider',
            label: 'Provider',
            options: ['web_push', 'apns', 'wns', 'fcm'],
            optionLabel: providerLabel,
          },
        ]
      : []),
    { key: 'from', label: 'Created from (UTC)', type: 'datetime-local' },
    { key: 'to', label: 'Created through (UTC)', type: 'datetime-local' },
  ];
  const query = useAdminRead(
    `operations/${kind}` +
      readQuery(params, [...fields.map((field) => field.key), 'cursor', 'attentionOnly']),
    readPageSchema(operationSchema),
  );
  return (
    <Page
      eyebrow="Service operations"
      title="Operations"
      description="Inspect delivery and maintenance records. All operations are read-only."
      action={<RefreshButton busy={query.isFetching || activity.isFetching} onClick={refresh} />}
    >
      <DeploymentActivityPanel
        activity={activity.isError ? undefined : activity.data}
        loading={activity.isPending}
      />
      <Tabs
        value={kind}
        variant="scrollable"
        scrollButtons="auto"
        aria-label="Operation categories"
      >
        {operationKinds.map((value) => (
          <Tab
            key={value}
            value={value}
            label={operationLabels[value]}
            component={Link}
            to={`/operations/${value}${readQuery(params, [
              'attentionOnly',
              'from',
              'to',
              ...(value !== 'attachment-cleanup' ? ['userProfileId'] : []),
            ])}`}
          />
        ))}
      </Tabs>
      {isDelivery && (
        <Alert severity="info">
          {isPush
            ? 'Each row is a past attempt. A rejected message leaves the registration intact. Another provider may have accepted the same reminder.'
            : 'A reminder counts as accepted when at least one push provider accepts it.'}{' '}
          Provider acceptance does not confirm that a notification appeared on the device.
        </Alert>
      )}
      <Surface>
        <Box sx={{ px: 2.5, pt: 2.5 }}>
          <ToggleButtonGroup
            exclusive
            value={String(attentionOnly)}
            onChange={(_, value: string | null) => {
              if (value)
                filters.apply({
                  attentionOnly: value,
                  ...(value === 'true' && historyRequired ? { status: '' } : {}),
                });
            }}
            aria-label="Operation attention filter"
          >
            <ToggleButton value="true">{isPush ? 'Past failures' : 'Needs attention'}</ToggleButton>
            <ToggleButton value="false">All records</ToggleButton>
          </ToggleButtonGroup>
        </Box>
        <FilterForm
          fields={fields}
          params={params}
          onApply={(values) => {
            filters.apply(
              !attentionOnly || requiresHistory(kind, values.status)
                ? { ...values, attentionOnly: 'false' }
                : values,
            );
          }}
        />
        {query.isPending ? (
          <Loading />
        ) : query.isError ? (
          <Failure error={query.error} />
        ) : (
          <>
            {query.data.items.length ? (
              <OperationsTable kind={kind} items={query.data.items} />
            ) : (
              <Empty message="No operations match these filters." />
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
