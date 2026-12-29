import { MenuItem, TextField } from '@mui/material';
import type { ActivityFilter } from '../../api/contracts';

const options = [
  { value: '', label: 'Any time', within: '', older: '' },
  { value: 'older7', label: 'Over 7 days ago', within: '', older: '7' },
  { value: 'older30', label: 'Over 30 days ago', within: '', older: '30' },
  { value: '7', label: 'Last 7 days', within: '7', older: '' },
  { value: '30', label: 'Last 30 days', within: '30', older: '' },
] as const;

type Props = {
  within: ActivityFilter;
  older: ActivityFilter;
  onChange: (within: ActivityFilter, older: ActivityFilter) => void;
};

export function RegistrationFilter({ within, older, onChange }: Props) {
  return (
    <TextField
      select
      label="Registered"
      value={older ? `older${older}` : within}
      slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }}
      onChange={(event) => {
        const option = options.find((entry) => entry.value === event.target.value);
        if (option) onChange(option.within, option.older);
      }}
      sx={{ minWidth: 190 }}
    >
      {options.map(({ value, label }) => (
        <MenuItem key={value} value={value}>
          {label}
        </MenuItem>
      ))}
    </TextField>
  );
}
