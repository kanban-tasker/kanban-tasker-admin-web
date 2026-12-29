import { Alert, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { request } from '../../api/client';
import { billingSchema } from '../../api/contracts';
import { DateLabel, Failure, Loading } from '../Page';
import { Details } from '../admin/Details';
import { RefreshButton } from '../admin/ReadControls';
import { AccountPanel } from './AccountPanel';

export function BillingPanel({ id }: { id: string }) {
  const query = useQuery({
    queryKey: ['user-billing', id],
    queryFn: ({ signal }) => request('users/' + id + '/billing', billingSchema, { signal }),
    staleTime: 60000,
  });

  return (
    <AccountPanel
      title="Plan & access"
      action={<RefreshButton busy={query.isFetching} onClick={() => void query.refetch()} />}
    >
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <Failure error={query.error} />
      ) : query.data.state !== 'available' ? (
        <Alert severity="info" sx={{ m: 2 }}>
          {query.data.state === 'disabled'
            ? 'Billing is disabled in this environment.'
            : 'Billing is unavailable. Plan and access could not be confirmed.'}
        </Alert>
      ) : (
        <Details
          rows={[
            [
              'Plan',
              <Typography component="span" variant="inherit" sx={{ fontWeight: 650 }}>
                {query.data.planCode ?? 'No plan reported'}
              </Typography>,
            ],
            ['Subscription', query.data.subscriptionStatus ?? 'Unknown'],
            ['Access source', query.data.accessSource ?? 'Not provided'],
            ['Access expires', <DateLabel value={query.data.accessExpiresAt} />],
          ]}
        />
      )}
    </AccountPanel>
  );
}
