import NavigateBefore from '@mui/icons-material/FirstPage';
import NavigateNext from '@mui/icons-material/NavigateNext';
import Refresh from '@mui/icons-material/Refresh';
import { Button, Stack, Typography } from '@mui/material';

export function RefreshButton({ busy, onClick }: { busy: boolean; onClick: () => void }) {
  return (
    <Button
      variant="outlined"
      startIcon={
        <Refresh
          sx={
            busy
              ? {
                  animation: 'spin 1s linear infinite',
                  '@keyframes spin': { to: { transform: 'rotate(360deg)' } },
                }
              : undefined
          }
        />
      }
      disabled={busy}
      onClick={onClick}
    >
      Refresh
    </Button>
  );
}

export function ReadPagination({
  count,
  total,
  cursor,
  next,
  onChange,
}: {
  count: number;
  total: number;
  cursor: string | null;
  next: string | null;
  onChange: (cursor: string | null) => void;
}) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      sx={{
        px: 2,
        py: 1.5,
        borderTop: 1,
        borderColor: 'divider',
        gap: 1,
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <Typography variant="body2">
        Showing {count} of {total} matching records
      </Typography>
      <Stack direction="row" spacing={1}>
        <Button
          size="small"
          startIcon={<NavigateBefore />}
          disabled={!cursor}
          onClick={() => onChange(null)}
        >
          First page
        </Button>
        <Button
          size="small"
          endIcon={<NavigateNext />}
          disabled={!next}
          onClick={() => onChange(next)}
        >
          Next page
        </Button>
      </Stack>
    </Stack>
  );
}

export function UtcDate({ value }: { value: string | null }) {
  return (
    <>
      {value
        ? new Date(value).toISOString().replace('T', ' ').replace('.000Z', 'Z').replace('Z', ' UTC')
        : '—'}
    </>
  );
}
