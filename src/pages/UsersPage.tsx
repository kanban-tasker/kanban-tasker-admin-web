import ChevronRight from '@mui/icons-material/ChevronRight';
import Clear from '@mui/icons-material/Clear';
import Refresh from '@mui/icons-material/Refresh';
import Search from '@mui/icons-material/Search';
import {
  Alert,
  Box,
  Button,
  IconButton,
  InputAdornment,
  Stack,
  TableCell,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { Link, Navigate, useLocation } from 'react-router';
import { ResponsiveTable, TableDate } from '../components/ResponsiveTable';
import { UserActivitySummary } from '../components/UserActivitySummary';
import { useUsers, useUsersSummary } from '../hooks/useUsers';
import { Failure, Loading, Page, Surface } from '../components/Page';
import { RegistrationFilter } from '../components/users/RegistrationFilter';
import { PlatformReport } from '../components/users/PlatformReport';
import { activityWindow, establishedDays, selectedActivity } from '../features/users/activity';
import { activityPlatformName, platformFilter, platformName } from '../features/users/platforms';
import { Pagination } from '../components/Pagination';
import { usePagination } from '../hooks/usePagination';

export default function UsersPage() {
  const paging = usePagination();
  if (
    activityWindow(paging.params.get('createdMoreThanDays')) &&
    paging.params.has('createdWithinDays')
  ) {
    const normalized = new URLSearchParams(paging.params);
    normalized.delete('createdWithinDays');
    normalized.delete('cursor');
    return <Navigate replace to={{ search: normalized.toString() }} />;
  }

  return <UsersDirectory paging={paging} />;
}

function UsersDirectory({ paging }: { paging: ReturnType<typeof usePagination> }) {
  const location = useLocation();
  const search = paging.params.get('search') ?? '';
  const activity = activityWindow(paging.params.get('activeWithinDays'));
  const createdWithinDays = activityWindow(paging.params.get('createdWithinDays'));
  const olderThan = activityWindow(paging.params.get('createdMoreThanDays'));
  const selected = selectedActivity(activity, olderThan);
  const signupPlatform = platformFilter(paging.params.get('signupPlatform'));
  const lastSignInPlatform = platformFilter(paging.params.get('lastSignInPlatform'));
  const lastActivePlatform = platformFilter(paging.params.get('lastActivePlatform'));
  const platformFiltered = Boolean(signupPlatform || lastSignInPlatform || lastActivePlatform);
  const filtered = Boolean(
    search || activity || createdWithinDays || olderThan || platformFiltered,
  );
  const query = useUsers({
    search,
    activeWithinDays: activity,
    cursor: paging.cursor,
    createdWithinDays,
    createdMoreThanDays: olderThan,
    signupPlatform,
    lastSignInPlatform,
    lastActivePlatform,
  });
  const summary = useUsersSummary();
  const report = summary.isSuccess && summary.data.platformCounts ? summary.data : undefined;
  const showPlatforms = Boolean(
    report ||
    query.data?.items.some((user) => 'signupPlatform' in user || 'lastSignInPlatform' in user),
  );
  const showActivity = query.data?.items.some((row) => row.lastActivePlatform !== undefined);
  const missingActivityReport =
    lastActivePlatform &&
    !summary.isPending &&
    !report?.platformCounts?.some((row) => row.lastActiveCount !== undefined);
  // During a rolling upgrade, the list and the summary can come from different API versions.
  const missingPlatformFields = query.data?.items.some(
    (row) =>
      (signupPlatform && row.signupPlatform === undefined) ||
      (lastSignInPlatform && row.lastSignInPlatform === undefined) ||
      (lastActivePlatform && row.lastActivePlatform === undefined),
  );
  // A legacy list can return an unfiltered total even after its cursor runs out of rows.
  const unverifiedTotal =
    platformFiltered && query.data?.items.length === 0 && query.data.totalCount > 0;

  return (
    <Page
      eyebrow="Customer support"
      title="Users"
      description="Find an account and understand its access. User records are read-only."
      action={
        <Button
          startIcon={<Refresh />}
          disabled={query.isFetching || summary.isFetching}
          onClick={() => {
            void query.refetch();
            void summary.refetch();
          }}
        >
          Refresh
        </Button>
      }
    >
      <Surface>
        <Box sx={{ px: { xs: 2, sm: 2.5 }, pt: 2.5, containerType: 'inline-size' }}>
          <UserActivitySummary
            value={selected}
            onChange={(value) => {
              if (value === '7' || value === '30') {
                if (activity === value && establishedDays(selected)) {
                  paging.setFilters({ activeWithinDays: value, createdMoreThanDays: '' });
                } else {
                  paging.setFilter('activeWithinDays', value);
                }
                return;
              }

              const establishedWindow = establishedDays(value);
              paging.setFilters({
                activeWithinDays: establishedWindow,
                createdMoreThanDays: establishedWindow,
                createdWithinDays: '',
              });
            }}
            summary={summary.data}
            pending={summary.isPending}
            unavailable={summary.isError}
          />
          {report && (
            <PlatformReport
              summary={report}
              filters={{ signupPlatform, lastSignInPlatform, lastActivePlatform }}
              onChange={paging.toggleFilter}
            />
          )}
          {platformFiltered &&
            (missingPlatformFields || missingActivityReport || (!summary.isPending && !report)) && (
              <Alert
                severity="warning"
                sx={{ mt: 1.5 }}
                action={
                  <Button
                    color="inherit"
                    onClick={() =>
                      paging.setFilters({
                        signupPlatform: '',
                        lastSignInPlatform: '',
                        lastActivePlatform: '',
                      })
                    }
                  >
                    Clear platforms
                  </Button>
                }
              >
                Platform reporting is unavailable. Clear the platform filters to view all matching
                users.
              </Alert>
            )}
          <Box
            component="form"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget as HTMLFormElement);
              paging.setFilter('search', String(form.get('search') ?? '').trim());
            }}
            sx={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr) auto auto auto',
              alignItems: 'center',
              gap: 1.5,
              py: 2.5,
              '@container (max-width: 650px)': {
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                '& > .MuiFormControl-root, & > button:only-of-type': { gridColumn: '1 / -1' },
              },
            }}
          >
            <TextField
              label="Search by email or user ID"
              key={search}
              name="search"
              defaultValue={search}
              slotProps={{
                htmlInput: { maxLength: 320 },
                input: {
                  endAdornment: search && (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        aria-label="Clear search"
                        edge="end"
                        onClick={() => paging.setFilter('search', '')}
                      >
                        <Clear fontSize="small" />
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />
            <RegistrationFilter
              within={createdWithinDays}
              older={olderThan}
              onChange={(within, older) =>
                paging.setFilters({ createdWithinDays: within, createdMoreThanDays: older })
              }
            />
            <Button type="submit" variant="contained" startIcon={<Search />}>
              Search
            </Button>
            {filtered && (
              <Button
                type="reset"
                onClick={() =>
                  paging.setFilters({
                    search: '',
                    createdWithinDays: '',
                    createdMoreThanDays: '',
                    activeWithinDays: '',
                    signupPlatform: '',
                    lastSignInPlatform: '',
                    lastActivePlatform: '',
                  })
                }
              >
                Reset filters
              </Button>
            )}
          </Box>
        </Box>
        {query.isPending ? (
          <Loading />
        ) : query.isError ? (
          <Failure error={query.error} retry={() => void query.refetch()} />
        ) : missingPlatformFields ? null : (
          <>
            {query.data.items.length === 0 ? (
              <Box role="status" sx={{ p: 4, textAlign: 'center' }}>
                <Typography variant="h6">
                  {unverifiedTotal ? 'No accounts on this page.' : 'No accounts found.'}
                </Typography>
                {filtered && (
                  <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
                    {unverifiedTotal
                      ? 'The total for these platform filters could not be verified.'
                      : 'Check the email or user ID, or reset the filters to search all users.'}
                  </Typography>
                )}
              </Box>
            ) : (
              <ResponsiveTable
                headings={[
                  'User',
                  'Joined',
                  'Last seen',
                  ...(showPlatforms ? ['Sign-up platform', 'Last sign-in platform'] : []),
                  ...(showActivity ? ['Last active platform'] : []),
                  'Workspaces',
                  '',
                ]}
                label="Users"
              >
                {query.data.items.map((row) => (
                  <TableRow key={row.id} hover>
                    <TableCell sx={{ overflowWrap: 'anywhere' }}>
                      <Stack
                        direction="row"
                        sx={{ alignItems: 'baseline', gap: 1, flexWrap: 'wrap' }}
                      >
                        <Typography variant="body2" sx={{ fontWeight: 650 }}>
                          {row.displayName || 'Unnamed user'}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          User #{row.id}
                        </Typography>
                      </Stack>
                      <Typography variant="body2" color="textSecondary">
                        {row.email}
                      </Typography>
                      {row.stayedLocalAt && (
                        <Typography variant="caption" color="textSecondary">
                          Chose “Stay local” on Windows ·{' '}
                          {new Date(row.stayedLocalAt).toLocaleDateString()}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <TableDate value={row.createdAt} />
                    </TableCell>
                    <TableCell>
                      <TableDate value={row.lastSeenAt} />
                    </TableCell>
                    {showPlatforms && (
                      <>
                        <TableCell>{platformName(row.signupPlatform)}</TableCell>
                        <TableCell>{platformName(row.lastSignInPlatform)}</TableCell>
                      </>
                    )}
                    {showActivity && (
                      <TableCell>{activityPlatformName(row.lastActivePlatform)}</TableCell>
                    )}
                    <TableCell sx={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>
                      {row.workspaceCount}
                    </TableCell>
                    <TableCell align="right">
                      <Button
                        component={Link}
                        to={'/users/' + row.id}
                        state={{ directorySearch: location.search }}
                        aria-label={
                          'View account for ' + (row.displayName || 'User') + ' #' + row.id
                        }
                        size="small"
                        endIcon={<ChevronRight />}
                        sx={{ whiteSpace: 'nowrap' }}
                      >
                        View account
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </ResponsiveTable>
            )}
            <Pagination
              count={query.data.items.length}
              totalCount={unverifiedTotal ? undefined : query.data.totalCount}
              cursor={paging.cursor}
              nextCursor={query.data.nextCursor}
              onChange={paging.next}
            />
          </>
        )}
      </Surface>
    </Page>
  );
}
