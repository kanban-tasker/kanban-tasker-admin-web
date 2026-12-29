import { Alert, Button, Stack, Typography } from '@mui/material';
import { loadedBuild } from '../../config/build';
import { useFrontendBuild } from '../../hooks/useFrontendBuild';
import { Surface } from '../Page';

export function FrontendBuildPanel({ query }: { query: ReturnType<typeof useFrontendBuild> }) {
  const newer = query.data && query.data.revision !== loadedBuild.revision;
  return (
    <Surface>
      <Stack spacing={0.75} sx={{ p: 2.25 }}>
        <Typography variant="h6" component="h2">
          Loaded frontend
        </Typography>
        <Typography>Version: {loadedBuild.version}</Typography>
        <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
          Revision: {loadedBuild.revision}
        </Typography>
        {query.isFetching ? (
          <Typography role="status">Checking the served frontend version…</Typography>
        ) : query.isError ? (
          <Alert severity="warning">
            The served frontend version is unavailable. The loaded revision above remains accurate.
          </Alert>
        ) : newer ? (
          <Alert
            severity="info"
            action={<Button onClick={() => window.location.reload()}>Reload</Button>}
          >
            A different frontend revision is now available. Save any drafts before reloading.
          </Alert>
        ) : (
          <Typography variant="body2" color="success">
            The loaded and served frontend revisions match.
          </Typography>
        )}
      </Stack>
    </Surface>
  );
}
