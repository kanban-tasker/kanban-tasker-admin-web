import ArrowBack from '@mui/icons-material/ArrowBack';
import { Alert, Box, Button, Chip, Stack, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { feedbackCategoryLabel } from '../components/feedback/feedbackCategory';
import { Link, useParams, useSearchParams } from 'react-router';
import { request } from '../api/client';
import { feedbackSchema } from '../api/contracts';
import { useCommerce } from '../auth/CommerceContext';
import { FeedbackScreenshot } from '../components/feedback/FeedbackScreenshot';
import { FeedbackTriagePanel } from '../components/feedback/FeedbackTriagePanel';
import { DateLabel, Failure, Loading, Page, Surface } from '../components/Page';

export default function FeedbackDetailPage() {
  const commerce = useCommerce();
  const { id } = useParams();
  const [params] = useSearchParams();
  const query = useQuery({
    queryKey: ['feedback-detail', id],
    queryFn: ({ signal }) => request('feedback/' + id, feedbackSchema, { signal }),
  });
  if (query.isPending) return <Loading />;
  if (query.isError) return <Failure error={query.error} retry={() => void query.refetch()} />;
  const row = query.data;
  return (
    <Page
      eyebrow="Feedback detail"
      title={'Submission #' + row.id}
      description="Review the original message, client context, and follow-up consent."
      action={
        <Button
          component={Link}
          startIcon={<ArrowBack />}
          to={'/feedback' + (params.size ? '?' + params.toString() : '')}
        >
          Back to feedback
        </Button>
      }
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0,1fr)', lg: 'minmax(0,1.25fr) minmax(0,1fr)' },
          gap: 2,
          alignItems: 'start',
          overflowWrap: 'anywhere',
        }}
      >
        <Surface>
          <Stack
            spacing={2.5}
            sx={{
              p: { xs: 2, sm: 2.5 },
            }}
          >
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              sx={{
                gap: 1,
                justifyContent: 'space-between',
              }}
            >
              <Box>
                <Typography variant="h6" component="h2">
                  {row.displayName || 'User #' + row.userProfileId}
                </Typography>
                <Typography color="textSecondary" variant="body2">
                  <DateLabel value={row.createdAt} />
                </Typography>
              </Box>
              <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', textTransform: 'capitalize' }}>
                <Chip size="small" label={feedbackCategoryLabel(row.category, commerce)} />
                <Chip
                  size="small"
                  label={row.status}
                  color={row.status === 'new' ? 'primary' : 'default'}
                  variant="outlined"
                />
              </Stack>
            </Stack>
            <Typography sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.65 }}>{row.message}</Typography>
            <Alert severity={row.canContact ? 'info' : 'warning'} role="note">
              {row.canContact
                ? 'Contact permitted: ' + row.contactEmail
                : 'This user did not agree to be contacted about this submission.'}
            </Alert>
            <Box
              component="dl"
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: 'repeat(2,minmax(0,1fr))' },
                gap: 2,
              }}
            >
              {[
                ['Client', row.clientKind],
                ['Version', row.appVersion],
                ['Screen', row.pageOrView],
                ['OS / browser', row.osOrBrowser],
              ].map(([label, value]) => (
                <Box key={label}>
                  <Typography component="dt" variant="caption" color="textSecondary">
                    {label}
                  </Typography>
                  <Typography component="dd" sx={{ m: 0 }} variant="body2">
                    {value || 'Not provided'}
                  </Typography>
                </Box>
              ))}
            </Box>
            <Button
              component={Link}
              to={'/users/' + row.userProfileId}
              sx={{ alignSelf: 'flex-start' }}
            >
              View user #{row.userProfileId}
            </Button>
            {row.attachments.length > 0 && (
              <Box>
                <Typography component="h2" variant="subtitle1" sx={{ mb: 1, fontWeight: 650 }}>
                  Screenshots
                </Typography>
                {row.attachments.map((x) =>
                  x.expiredAt || new Date(x.retentionExpiresAt) < new Date() ? (
                    <Typography key={x.id} color="textSecondary">
                      {x.fileName} — expired
                    </Typography>
                  ) : (
                    <FeedbackScreenshot
                      key={x.id}
                      feedbackId={row.id}
                      id={x.id}
                      name={x.fileName}
                    />
                  ),
                )}
              </Box>
            )}
          </Stack>
        </Surface>
        <FeedbackTriagePanel key={row.id} id={row.id} />
      </Box>
    </Page>
  );
}
