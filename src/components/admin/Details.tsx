import { Box, Typography } from '@mui/material';
import type { ReactNode } from 'react';

export function Details({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <Box
      component="dl"
      sx={{ m: 0, px: { xs: 2, sm: 2.5 }, py: 0.75, containerType: 'inline-size' }}
    >
      {rows.map(([label, value]) => (
        <Box
          key={label}
          sx={{
            py: 1.3,
            display: 'grid',
            gap: 0.25,
            alignItems: 'baseline',
            overflowWrap: 'anywhere',
            '& + &': { borderTop: '1px solid', borderColor: 'divider' },
            '@container (min-width: 400px)': {
              gridTemplateColumns: 'minmax(130px, 25%) minmax(0, 1fr)',
              gap: 2,
            },
          }}
        >
          <Typography component="dt" variant="body2" color="textSecondary">
            {label}
          </Typography>
          <Typography component="dd" sx={{ m: 0, minWidth: 0, fontWeight: 500 }}>
            {value ?? '—'}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}
