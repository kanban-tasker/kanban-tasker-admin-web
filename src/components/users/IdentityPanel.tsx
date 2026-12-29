import { Stack, Typography } from '@mui/material';
import { identitySchema } from '../../api/observability';
import { Empty, Failure, Loading } from '../Page';
import { RefreshButton, UtcDate } from '../admin/ReadControls';
import { useAdminRead } from '../../hooks/useAdminRead';
import { AccountPanel } from './AccountPanel';

export function IdentityPanel({ id }: { id: string }) {
  const query = useAdminRead(`users/${id}/identities`, identitySchema.array());
  return (
    <AccountPanel
      title="Sign-in identities"
      action={<RefreshButton busy={query.isFetching} onClick={() => void query.refetch()} />}
    >
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <Failure error={query.error} />
      ) : query.data.length === 0 ? (
        <Empty message="Linked identity details are unavailable for this legacy account." />
      ) : (
        query.data.map((identity, index) => (
          <Stack
            key={`${identity.provider}-${index}`}
            spacing={0.6}
            sx={{
              p: { xs: 2, sm: 2.5 },
              overflowWrap: 'anywhere',
              borderTop: index ? 1 : 0,
              borderColor: 'divider',
            }}
          >
            <Typography sx={{ fontWeight: 650 }}>{identity.provider}</Typography>
            <Typography variant="body2">{identity.email || 'No email recorded'}</Typography>
            <Typography
              variant="body2"
              color={identity.emailVerified ? 'success' : 'textSecondary'}
            >
              Email verification: {identity.emailVerified ? 'Verified' : 'Not verified'}
            </Typography>
            <Typography variant="body2" sx={{ pt: 0.75, fontVariantNumeric: 'tabular-nums' }}>
              Linked: <UtcDate value={identity.createdAt} />
            </Typography>
            <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums' }}>
              Last used: <UtcDate value={identity.lastUsedAt} />
            </Typography>
          </Stack>
        ))
      )}
      <Typography
        color="textSecondary"
        variant="caption"
        sx={{ display: 'block', px: { xs: 2, sm: 2.5 }, pb: 2 }}
      >
        Stored identity details. Provider availability is not checked here.
      </Typography>
    </AccountPanel>
  );
}
