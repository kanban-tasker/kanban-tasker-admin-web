import { Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { Surface } from '../Page';

export function AccountPanel({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Surface>
      <Stack
        direction="row"
        sx={{
          px: { xs: 2, sm: 2.5 },
          py: 1.25,
          minHeight: 60,
          gap: 1,
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Typography component="h2" variant="h6">
          {title}
        </Typography>
        {action}
      </Stack>
      {children}
    </Surface>
  );
}
