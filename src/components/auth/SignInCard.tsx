import { Paper, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { BrandLogo } from '../BrandLogo';

export function SignInCard({ children }: { children: ReactNode }) {
  return (
    <Stack sx={{ minHeight: '100dvh', alignItems: 'center', justifyContent: 'center', p: 3 }}>
      <Paper
        variant="outlined"
        sx={{
          p: { xs: 3, sm: 5 },
          maxWidth: 460,
          boxShadow: '0 12px 34px #1023450a',
          width: '100%',
        }}
      >
        <Stack spacing={3}>
          <Stack direction="row" sx={{ alignItems: 'center', gap: 1.5 }}>
            <BrandLogo size={50} />
            <Typography variant="h4" component="h1">
              Kanban Admin
            </Typography>
          </Stack>
          {children}
        </Stack>
      </Paper>
    </Stack>
  );
}
