import { Box } from '@mui/material';

export function BrandLogo({
  size = 52,
  decorative = false,
}: {
  size?: number;
  decorative?: boolean;
}) {
  return (
    <Box
      component="img"
      src="/boards.svg"
      alt={decorative ? '' : 'Kanban Tasker'}
      width={size}
      height={size}
      sx={{ display: 'block', objectFit: 'contain', flexShrink: 0 }}
    />
  );
}
