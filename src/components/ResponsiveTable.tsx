import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import type { ReactNode } from 'react';

export function TableDate({ value }: { value: string }) {
  if (!value) return <>—</>;
  const date = new Date(value);
  return (
    <Box component="time" dateTime={value} sx={{ fontVariantNumeric: 'tabular-nums' }}>
      {date.toLocaleDateString()}
      <Typography
        component="span"
        variant="caption"
        color="textSecondary"
        sx={{ display: 'block' }}
      >
        {date.toLocaleTimeString()}
      </Typography>
    </Box>
  );
}

/** Keep the primary cell and trailing action visible even in a narrow admin panel. */
export function ResponsiveTable({
  label,
  headings,
  children,
}: {
  label: string;
  headings: readonly string[];
  children: ReactNode;
}) {
  return (
    <TableContainer sx={{ containerType: 'inline-size' }}>
      <Table
        aria-label={label}
        sx={{
          '& td:first-of-type': { overflowWrap: 'anywhere' },
          '& td:last-of-type': { textAlign: 'right', whiteSpace: 'nowrap' },
          [`@container (max-width: ${headings.length > 5 ? 899 : 759}px)`]: {
            display: 'block',
            '& thead': {
              position: 'absolute',
              overflow: 'hidden',
              clipPath: 'inset(50%)',
              width: '1px',
              height: '1px',
            },
            '& tbody': { display: 'block' },
            '& tbody tr': {
              display: 'flex',
              alignItems: 'flex-start',
              flexWrap: 'wrap',
              gap: 1.5,
              p: 2,
              borderBottom: 1,
              borderColor: 'divider',
            },
            '& tbody tr:last-of-type': { borderBottom: 0 },
            '& td': {
              display: 'block',
              p: 0,
              border: 0,
              minWidth: 0,
              maxWidth: '100%',
              overflowWrap: 'anywhere',
            },
            '& td:first-of-type': { flexBasis: '100%' },
            '& td:last-of-type': { ml: 'auto', alignSelf: 'center' },
            ...Object.fromEntries(
              headings.slice(1, -1).map((heading, index) => [
                `& td:nth-of-type(${index + 2})::before`,
                {
                  content: JSON.stringify(heading),
                  display: 'block',
                  typography: 'caption',
                  fontWeight: 600,
                  color: 'text.secondary',
                  mb: 0.5,
                },
              ]),
            ),
          },
        }}
      >
        <TableHead>
          <TableRow>
            {headings.map((heading) => (
              <TableCell key={heading} aria-label={heading ? undefined : 'Actions'}>
                {heading}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>{children}</TableBody>
      </Table>
    </TableContainer>
  );
}
