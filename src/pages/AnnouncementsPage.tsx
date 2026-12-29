import Add from '@mui/icons-material/Add';
import EditOutlined from '@mui/icons-material/EditOutlined';
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import {
  Button,
  Chip,
  MenuItem,
  Stack,
  TableCell,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useContext } from 'react';
import { Link } from 'react-router';
import { queryString, request } from '../api/client';
import { announcementSchema, pageSchema } from '../api/contracts';
import { Empty, Failure, Loading, Page, Surface } from '../components/Page';
import { Pagination } from '../components/Pagination';
import { ResponsiveTable, TableDate } from '../components/ResponsiveTable';
import { RefreshButton } from '../components/admin/ReadControls';
import { AnnouncementAudienceContext, audienceName } from '../features/announcements/audience';
import { announcementStatus } from '../features/announcements/model';
import { usePagination } from '../hooks/usePagination';

export default function AnnouncementsPage() {
  const mode = useContext(AnnouncementAudienceContext);
  const paging = usePagination();
  const status = paging.params.get('status') ?? '';
  const query = useQuery({
    queryKey: ['announcements', status, paging.cursor],
    queryFn: ({ signal }) =>
      request(
        'announcements' + queryString({ status, cursor: paging.cursor }),
        pageSchema(announcementSchema),
        { signal },
      ),
  });

  return (
    <Page
      eyebrow="Product updates"
      title="Announcements"
      description="Schedule banners, review active notices and archive old messages."
      action={
        <Button
          component={Link}
          to={{ pathname: '/announcements/new', search: paging.params.toString() }}
          variant="contained"
          startIcon={<Add />}
        >
          New announcement
        </Button>
      }
    >
      <Surface>
        <Stack
          direction="row"
          sx={{
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 1.5,
            p: 2,
          }}
        >
          <TextField
            select
            label="Publication status"
            value={status}
            onChange={(e) => paging.setFilter('status', e.target.value)}
            slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }}
            sx={{ flex: '1 1 180px', maxWidth: { sm: 230 } }}
          >
            <MenuItem value="">All announcements</MenuItem>
            {['active', 'scheduled', 'expired', 'archived'].map((x) => (
              <MenuItem key={x} value={x}>
                {x[0].toUpperCase() + x.slice(1)}
              </MenuItem>
            ))}
          </TextField>
          <RefreshButton busy={query.isFetching} onClick={() => void query.refetch()} />
        </Stack>
        {query.isPending ? (
          <Loading />
        ) : query.isError ? (
          <Failure error={query.error} retry={() => void query.refetch()} />
        ) : (
          <>
            {query.data.items.length === 0 ? (
              <Empty message="Create an announcement or choose a different filter." />
            ) : (
              <ResponsiveTable
                label="Announcements"
                headings={['Announcement', 'Audience', 'Status', 'Starts', '']}
              >
                {query.data.items.map((x) => {
                  const publication = announcementStatus(x);
                  return (
                    <TableRow key={x.id} hover>
                      <TableCell>
                        <Typography
                          variant="body2"
                          sx={{
                            fontWeight: 600,
                          }}
                        >
                          {x.title}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          {x.severity[0].toUpperCase() + x.severity.slice(1)} ·{' '}
                          {x.dismissible ? 'Dismissible' : 'Pinned'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        {audienceName(x.audience, mode)}
                        {mode === 'allOnly' && x.audience !== 'all' && ' (saved)'}
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          variant="outlined"
                          color={
                            publication === 'Active'
                              ? 'success'
                              : publication === 'Scheduled'
                                ? 'primary'
                                : 'default'
                          }
                          label={publication}
                        />
                      </TableCell>
                      <TableCell>
                        <TableDate value={x.startsAt} />
                      </TableCell>
                      <TableCell>
                        <Button
                          component={Link}
                          size="small"
                          startIcon={x.archivedAt ? <VisibilityOutlined /> : <EditOutlined />}
                          aria-label={`${x.archivedAt ? 'View' : 'Edit'} announcement ${x.title}`}
                          to={{
                            pathname: '/announcements/' + x.id,
                            search: paging.params.toString(),
                          }}
                        >
                          {x.archivedAt ? 'View' : 'Edit'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </ResponsiveTable>
            )}
            <Pagination
              count={query.data.items.length}
              cursor={paging.cursor}
              nextCursor={query.data.nextCursor}
              onChange={paging.next}
            />
          </>
        )}
      </Surface>
    </Page>
  );
}
