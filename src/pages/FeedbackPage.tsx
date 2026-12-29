import ChevronRight from '@mui/icons-material/ChevronRight';
import {
  Box,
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
import { feedbackCategoryLabel } from '../components/feedback/feedbackCategory';
import { Link } from 'react-router';
import { queryString, request } from '../api/client';
import { feedbackSummarySchema, pageSchema } from '../api/contracts';
import { Empty, Failure, Loading, Page, Surface } from '../components/Page';
import { Pagination } from '../components/Pagination';
import { ResponsiveTable, TableDate } from '../components/ResponsiveTable';
import { RefreshButton } from '../components/admin/ReadControls';
import { useCommerce } from '../auth/CommerceContext';
import { usePagination } from '../hooks/usePagination';
import { FeedbackTriageFilters } from '../components/feedback/FeedbackTriageFilters';

export default function FeedbackPage() {
  const commerce = useCommerce();
  const paging = usePagination();
  const status = paging.params.get('status') ?? '';
  const category = paging.params.get('category') ?? '';
  const userProfileId = paging.params.get('userProfileId') ?? '';
  const priority = paging.params.get('priority') ?? '';
  const duplicates = paging.params.get('duplicates') ?? '';
  const duplicateOfId = paging.params.get('duplicateOfId') ?? '';
  const filtered = Boolean(
    status || category || userProfileId || priority || duplicates || duplicateOfId,
  );
  const query = useQuery({
    queryKey: [
      'feedback',
      status,
      category,
      userProfileId,
      priority,
      duplicates,
      duplicateOfId,
      paging.cursor,
    ],
    queryFn: ({ signal }) =>
      request(
        'feedback' +
          queryString({
            status,
            category,
            userProfileId,
            priority,
            duplicates,
            duplicateOfId,
            cursor: paging.cursor,
          }),
        pageSchema(feedbackSummarySchema),
        { signal },
      ),
  });

  return (
    <Page
      eyebrow="Customer support"
      title="Feedback"
      description="Review submissions, set priorities and link duplicate reports."
      action={
        <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
          {filtered && (
            <Button
              onClick={() =>
                paging.setFilters({
                  status: '',
                  category: '',
                  userProfileId: '',
                  priority: '',
                  duplicates: '',
                  duplicateOfId: '',
                })
              }
            >
              Clear filters
            </Button>
          )}
          <RefreshButton busy={query.isFetching} onClick={() => void query.refetch()} />
        </Stack>
      }
    >
      <Surface>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))',
              sm: 'repeat(2, minmax(0, 1fr))',
              lg: 'repeat(4, minmax(0, 1fr))',
            },
            gap: 1.5,
            p: 2,
          }}
        >
          <TextField
            select
            label="Status"
            value={status}
            onChange={(e) => paging.setFilter('status', e.target.value)}
            slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }}
          >
            <MenuItem value="">All statuses</MenuItem>
            {['new', 'reviewed', 'closed'].map((x) => (
              <MenuItem key={x} value={x}>
                {x[0].toUpperCase() + x.slice(1)}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Category"
            value={category}
            onChange={(e) => paging.setFilter('category', e.target.value)}
            slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }}
          >
            <MenuItem value="">All categories</MenuItem>
            {['bug', 'feature_request', 'billing_account', 'question_help', 'other'].map((x) => (
              <MenuItem key={x} value={x}>
                {feedbackCategoryLabel(x, commerce)}
              </MenuItem>
            ))}
          </TextField>
          <FeedbackTriageFilters
            priority={priority}
            duplicates={duplicates}
            setFilter={paging.setFilter}
          />
        </Box>
        {(duplicateOfId || userProfileId) && (
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, px: 2, pb: 2 }}>
            {duplicateOfId && (
              <Chip
                label={`Duplicates of #${duplicateOfId}`}
                onDelete={() => paging.setFilter('duplicateOfId', '')}
              />
            )}
            {userProfileId && (
              <Chip
                label={'User #' + userProfileId}
                onDelete={() => paging.setFilter('userProfileId', '')}
              />
            )}
          </Stack>
        )}
        {query.isPending ? (
          <Loading />
        ) : query.isError ? (
          <Failure error={query.error} retry={() => void query.refetch()} />
        ) : (
          <>
            {query.data.items.length === 0 ? (
              <Empty message="New submissions will appear here. Try changing your filters." />
            ) : (
              <ResponsiveTable
                label="Feedback"
                headings={['Submission', 'Category', 'Triage', 'Received', '']}
              >
                {query.data.items.map((row) => (
                  <TableRow key={row.id} hover>
                    <TableCell sx={{ maxWidth: 480 }}>
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 600,
                        }}
                      >
                        {row.displayName || 'User #' + row.userProfileId}
                      </Typography>
                      <Typography
                        variant="body2"
                        color="textSecondary"
                        sx={{
                          mt: 0.5,
                          overflowWrap: 'anywhere',
                          display: '-webkit-box',
                          WebkitLineClamp: 3,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {row.message}
                      </Typography>
                      <Box sx={{ mt: 0.5 }}>
                        <Typography variant="caption" color="textSecondary">
                          #{row.id} · {row.clientKind || 'Unknown client'}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell sx={{ textTransform: 'capitalize' }}>
                      {feedbackCategoryLabel(row.category, commerce)}
                    </TableCell>
                    <TableCell>
                      <Stack
                        direction="row"
                        sx={{
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 0.75,
                        }}
                      >
                        <Chip
                          size="small"
                          label={row.status[0].toUpperCase() + row.status.slice(1)}
                          color={row.status === 'new' ? 'primary' : 'default'}
                          variant="outlined"
                        />
                        <Chip
                          size="small"
                          label={row.priority[0].toUpperCase() + row.priority.slice(1)}
                          color={
                            row.priority === 'urgent'
                              ? 'error'
                              : row.priority === 'high'
                                ? 'warning'
                                : 'default'
                          }
                          variant="outlined"
                        />
                        {row.duplicateOfId !== null && (
                          <Chip
                            size="small"
                            label={`Duplicate of #${row.duplicateOfId}`}
                            variant="outlined"
                          />
                        )}
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <TableDate value={row.createdAt} />
                    </TableCell>
                    <TableCell>
                      <Button
                        component={Link}
                        aria-label={`Review submission #${row.id}`}
                        size="small"
                        endIcon={<ChevronRight />}
                        to={
                          '/feedback/' +
                          row.id +
                          (paging.params.size ? '?' + paging.params.toString() : '')
                        }
                      >
                        Review
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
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
