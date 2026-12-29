import { Box, Button, Typography } from '@mui/material';

export function Pagination({
  count,
  totalCount,
  cursor,
  nextCursor,
  onChange,
}: {
  count: number;
  totalCount?: number;
  cursor?: number;
  nextCursor: number | null;
  onChange: (value: number | null) => void;
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 2,
        alignItems: 'center',
        justifyContent: 'space-between',
        p: 2,
        borderTop: 1,
        borderColor: 'divider',
      }}
    >
      <Typography variant="body2" color="textSecondary">
        {totalCount === undefined
          ? `${count} results on this page`
          : `Showing ${count.toLocaleString()} of ${totalCount.toLocaleString()} matching users`}
      </Typography>
      <Box sx={{ display: 'flex', gap: 1 }}>
        <Button disabled={cursor === undefined} onClick={() => onChange(null)}>
          First page
        </Button>
        <Button disabled={nextCursor === null} onClick={() => onChange(nextCursor)}>
          Next page
        </Button>
      </Box>
    </Box>
  );
}
