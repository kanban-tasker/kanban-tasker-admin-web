import { Component, type ReactNode } from 'react';
import { Alert, Button, Stack, Typography } from '@mui/material';

export class AppErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <Stack spacing={3} sx={{ p: 5, maxWidth: 600, mx: 'auto' }}>
          <Typography variant="h4">Kanban Admin</Typography>
          <Alert severity="error">
            This page could not be displayed. Reload to recover your session.
          </Alert>
          <Button onClick={() => window.location.reload()}>Reload</Button>
        </Stack>
      );
    return this.props.children;
  }
}
