import { Button, MenuItem, Stack, TextField } from '@mui/material';

export type FilterField = {
  key: string;
  label: string;
  options?: readonly string[];
  optionLabel?: (value: string) => string;
  type?: 'number' | 'datetime-local';
  maxLength?: number;
};

function optionLabel(field: FilterField, value: string) {
  return field.optionLabel?.(value) ?? value.replaceAll('_', ' ');
}

export function FilterForm({
  fields,
  params,
  onApply,
}: {
  fields: FilterField[];
  params: URLSearchParams;
  onApply: (values: Record<string, string>) => void;
}) {
  return (
    <Stack
      key={params.toString()}
      component="form"
      direction="row"
      sx={{ px: { xs: 2, sm: 2.5 }, py: 2.5, gap: 2, flexWrap: 'wrap', alignItems: 'center' }}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget as HTMLFormElement);
        onApply(
          Object.fromEntries(
            fields.map((field) => {
              const value = String(data.get(field.key) ?? '').trim();
              const original = params.get(field.key) ?? '';
              const unchangedDate =
                field.type === 'datetime-local' &&
                value === original.replace(/Z$/, '').slice(0, 16);
              return [
                field.key,
                unchangedDate
                  ? original
                  : value && field.type === 'datetime-local'
                    ? new Date(value + 'Z').toISOString()
                    : value,
              ];
            }),
          ),
        );
      }}
    >
      {fields.map((field) => (
        <TextField
          key={field.key}
          name={field.key}
          label={field.label}
          select={!!field.options}
          type={field.type ?? 'text'}
          defaultValue={
            field.type === 'datetime-local'
              ? (params.get(field.key) ?? '').slice(0, 16)
              : (params.get(field.key) ?? '')
          }
          slotProps={{
            inputLabel: { shrink: true },
            select: field.options
              ? {
                  displayEmpty: true,
                  renderValue: (value) => (value ? optionLabel(field, String(value)) : 'All'),
                }
              : undefined,
            htmlInput: {
              maxLength: field.maxLength ?? 100,
              min: field.type === 'number' ? 1 : undefined,
            },
          }}
          sx={{
            minWidth: 0,
            flex: field.type === 'datetime-local' ? '1 1 224px' : '1 1 166px',
            maxWidth: { sm: 340 },
            '& input': { minWidth: 0 },
          }}
        >
          {field.options
            ? [
                <MenuItem key="all" value="">
                  All
                </MenuItem>,
                ...field.options.map((option) => (
                  <MenuItem key={option} value={option}>
                    {optionLabel(field, option)}
                  </MenuItem>
                )),
              ]
            : undefined}
        </TextField>
      ))}
      <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
        <Button type="submit" variant="contained">
          Apply filters
        </Button>
        <Button onClick={() => onApply(Object.fromEntries(fields.map((field) => [field.key, ''])))}>
          Clear filters
        </Button>
      </Stack>
    </Stack>
  );
}
