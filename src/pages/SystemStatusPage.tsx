import { Box, Stack, Typography } from '@mui/material';
import { systemStatusSchema } from '../api/adminServices';
import { Failure, Loading, Page } from '../components/Page';
import { RefreshButton, UtcDate } from '../components/admin/ReadControls';
import { FrontendBuildPanel } from '../components/system/FrontendBuildPanel';
import { SystemCheckCard } from '../components/system/SystemCheckCard';
import { useAdminRead } from '../hooks/useAdminRead';
import { useFrontendBuild } from '../hooks/useFrontendBuild';

export default function SystemStatusPage() {
  const query = useAdminRead('system/status', systemStatusSchema);
  const frontend = useFrontendBuild();
  const refresh = () => {
    void query.refetch();
    void frontend.refetch();
  };
  return (
    <Page
      eyebrow="Service information"
      title="System status"
      description="Check the running versions and dependencies. Results update when you open or refresh this page."
      action={<RefreshButton busy={query.isFetching || frontend.isFetching} onClick={refresh} />}
    >
      <FrontendBuildPanel query={frontend} />
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <Failure error={query.error} retry={refresh} />
      ) : query.data ? (
        <>
          <Stack spacing={1}>
            <Typography variant="h6" component="h2">
              API · {query.data.environment}
            </Typography>
            <Typography sx={{ overflowWrap: 'anywhere' }}>
              Version: {query.data.apiBuild.version} · Revision: {query.data.apiBuild.revision}
            </Typography>
            <Typography color="textSecondary" variant="body2">
              Last assessment: <UtcDate value={query.data.assessedAt} />. These are point-in-time
              results.
            </Typography>
          </Stack>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: 'minmax(0,1fr)',
                sm: 'repeat(2,minmax(0,1fr))',
                lg: 'repeat(3,minmax(0,1fr))',
              },
              gap: 2,
            }}
          >
            {query.data.checks.map((check) => (
              <SystemCheckCard key={check.key} check={check} />
            ))}
          </Box>
        </>
      ) : null}
    </Page>
  );
}
