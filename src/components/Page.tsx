import { Alert, Box, Button, CircularProgress, Paper, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';

export function Page({
  eyebrow,
  title,
  description,
  action,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Stack spacing={2.5}>
      <Stack
        direction="row"
        sx={{
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <Box sx={{ minWidth: 0, flex: '1 1 220px', overflowWrap: 'anywhere' }}>
          <Typography
            variant="overline"
            color="primary"
            sx={{ display: { xs: 'inline', sm: 'none' } }}
          >
            {eyebrow}
          </Typography>
          <Typography variant="h4" component="h1" sx={{ mt: 0.25, mb: 0.6 }}>
            {title}
          </Typography>
          <Typography color="textSecondary">{description}</Typography>
        </Box>
        {action}
      </Stack>
      {children}
    </Stack>
  );
}

export function Surface({ children }: { children: ReactNode }) {
  return (
    <Paper variant="outlined" sx={{ overflow: 'hidden', minWidth: 0 }}>
      {children}
    </Paper>
  );
}

export function Loading() {
  return (
    <Stack
      role="status"
      direction="row"
      sx={{
        alignItems: 'center',
        gap: 2,
        p: 4,
      }}
    >
      <CircularProgress size={22} />
      <Typography>Loading…</Typography>
    </Stack>
  );
}

export function Failure({ error, retry }: { error: unknown; retry?: () => void }) {
  return (
    <Alert
      severity="error"
      action={
        retry ? (
          <Button color="inherit" onClick={retry}>
            Retry
          </Button>
        ) : undefined
      }
    >
      {error instanceof Error ? error.message : 'Something went wrong.'}
    </Alert>
  );
}

export function Empty({ message }: { message: string }) {
  return (
    <Box sx={{ py: 5, px: 3, textAlign: 'center' }}>
      <Typography variant="h6">Nothing here yet</Typography>
      <Typography color="textSecondary" sx={{ mt: 1 }}>
        {message}
      </Typography>
    </Box>
  );
}

export function DateLabel({ value }: { value: string | null | undefined }) {
  return <>{value ? new Date(value).toLocaleString() : '—'}</>;
}
