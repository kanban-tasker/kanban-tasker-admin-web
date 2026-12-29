import { MenuItem, TextField } from '@mui/material';

export function FeedbackTriageFilters({
  priority,
  duplicates,
  setFilter,
}: {
  priority: string;
  duplicates: string;
  setFilter: (key: string, value: string) => void;
}) {
  return (
    <>
      <TextField
        select
        label="Priority"
        value={priority}
        onChange={(event) => setFilter('priority', event.target.value)}
        slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }}
      >
        <MenuItem value="">All priorities</MenuItem>
        {['low', 'normal', 'high', 'urgent'].map((value) => (
          <MenuItem key={value} value={value}>
            {value[0].toUpperCase() + value.slice(1)}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        select
        label="Original / duplicate"
        value={duplicates}
        onChange={(event) => setFilter('duplicates', event.target.value)}
        slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }}
      >
        <MenuItem value="">All submissions</MenuItem>
        <MenuItem value="originals">Originals</MenuItem>
        <MenuItem value="duplicates">Duplicates</MenuItem>
      </TextField>
    </>
  );
}
