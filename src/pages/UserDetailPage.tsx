import { useCommerce } from '../auth/CommerceContext';
import ArrowBack from '@mui/icons-material/ArrowBack';
import { Alert, Box, Button, Chip, Stack, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation, useParams } from 'react-router';
import { queryString, request } from '../api/client';
import { pageSchema, userSchema, workspaceSchema } from '../api/contracts';
import { DateLabel, Empty, Failure, Loading, Page } from '../components/Page';
import { Details } from '../components/admin/Details';
import { AccountPanel } from '../components/users/AccountPanel';
import { Pagination } from '../components/Pagination';
import { BillingPanel } from '../components/users/BillingPanel';
import { IdentityPanel } from '../components/users/IdentityPanel';
import { UsagePanel } from '../components/users/UsagePanel';
import { activityPlatformName, mcpExplanation, platformName } from '../features/users/platforms';
import { usePagination } from '../hooks/usePagination';

export default function UserDetailPage() {
  const commerce = useCommerce();
  const { id = '' } = useParams();
  const { state } = useLocation();
  const directorySearch = typeof state?.directorySearch === 'string' ? state.directorySearch : '';
  const paging = usePagination();
  const user = useQuery({
    queryKey: ['user', id],
    queryFn: ({ signal }) => request('users/' + id, userSchema, { signal }),
  });
  const workspaces = useQuery({
    queryKey: ['user-workspaces', id, paging.cursor],
    queryFn: ({ signal }) =>
      request(
        'users/' + id + '/workspaces' + queryString({ cursor: paging.cursor }),
        pageSchema(workspaceSchema),
        { signal },
      ),
    enabled: user.isSuccess,
  });
  if (user.isPending) return <Loading />;
  const returnLink = (
    <Button
      component={Link}
      to={{ pathname: '/users', search: directorySearch }}
      startIcon={<ArrowBack />}
    >
      Back to users
    </Button>
  );
  if (user.isError) {
    return (
      <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
        {returnLink}
        <Failure error={user.error} retry={() => void user.refetch()} />
      </Stack>
    );
  }
  return (
    <Page
      eyebrow={'User #' + user.data.id}
      title={user.data.displayName || 'User account'}
      description={user.data.email}
      action={returnLink}
    >
      <Alert severity="info">
        Read-only support view. Account and workspace content cannot be edited here.
      </Alert>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'repeat(2, minmax(0, 1fr))' },
          gap: 2,
        }}
      >
        <AccountPanel
          title="Account details"
          action={
            <Button component={Link} to={'/feedback?userProfileId=' + id} size="small">
              View related feedback
            </Button>
          }
        >
          <Details
            rows={[
              ['User ID', '#' + user.data.id],
              ['Joined', <DateLabel value={user.data.createdAt} />],
              ['Sign-up platform', platformName(user.data.signupPlatform)],
              ['Last identified sign-in', platformName(user.data.lastSignInPlatform)],
              ...(user.data.lastActivePlatform !== undefined
                ? [
                    [
                      'Last active platform',
                      activityPlatformName(user.data.lastActivePlatform),
                    ] as [string, string],
                  ]
                : []),
              ['Last seen', <DateLabel value={user.data.lastSeenAt} />],
              ['Workspace memberships', user.data.workspaceCount.toLocaleString()],
            ]}
          />
          {(user.data.signupPlatform === 'mcp' || user.data.lastSignInPlatform === 'mcp') && (
            <Typography
              variant="body2"
              color="textSecondary"
              sx={{ px: { xs: 2, sm: 2.5 }, pb: 2 }}
            >
              {mcpExplanation}
            </Typography>
          )}
          {user.data.stayedLocalAt && (
            <Typography
              variant="body2"
              color="textSecondary"
              sx={{ px: { xs: 2, sm: 2.5 }, pb: 2 }}
            >
              Selected “Stay local” in the Windows app on{' '}
              <DateLabel value={user.data.stayedLocalAt} />. Current storage mode is unknown.
            </Typography>
          )}
        </AccountPanel>
        {commerce && <BillingPanel id={id} />}
        <IdentityPanel id={id} />
        <UsagePanel id={id} />
      </Box>
      <AccountPanel title="Workspace memberships">
        {workspaces.isPending ? (
          <Loading />
        ) : workspaces.isError ? (
          <Failure error={workspaces.error} retry={() => void workspaces.refetch()} />
        ) : (
          <>
            {workspaces.data.items.length === 0 ? (
              <Empty message="This user has no workspace memberships." />
            ) : (
              workspaces.data.items.map((x) => (
                <Stack
                  key={x.id}
                  direction="row"
                  sx={{
                    gap: 2,
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    px: { xs: 2, sm: 2.5 },
                    py: 2,
                    flexWrap: 'wrap',
                    '& + &': { borderTop: 1, borderColor: 'divider' },
                  }}
                >
                  <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                    <Typography
                      sx={{
                        fontWeight: 600,
                      }}
                    >
                      {x.name}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      Workspace #{x.id}
                      {x.archived ? ' · Archived' : ''} · Joined <DateLabel value={x.joinedAt} />
                    </Typography>
                  </Box>
                  <Chip size="small" variant="outlined" label={x.role} />
                </Stack>
              ))
            )}
            <Pagination
              count={workspaces.data.items.length}
              cursor={paging.cursor}
              nextCursor={workspaces.data.nextCursor}
              onChange={(cursor) => paging.next(cursor, { directorySearch })}
            />
          </>
        )}
      </AccountPanel>
    </Page>
  );
}
