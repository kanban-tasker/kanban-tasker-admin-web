import { alpha, Box, CardActionArea, Paper, Stack, Typography } from '@mui/material';
import PeopleOutlined from '@mui/icons-material/PeopleOutlined';
import ForumOutlined from '@mui/icons-material/ForumOutlined';
import CampaignOutlined from '@mui/icons-material/CampaignOutlined';
import ScheduleOutlined from '@mui/icons-material/ScheduleOutlined';
import ArrowForward from '@mui/icons-material/ArrowForward';
import { Link } from 'react-router';
import { overviewSchema } from '../api/observability';
import { Failure, Loading, Page } from '../components/Page';
import { RefreshButton } from '../components/admin/ReadControls';
import { useAdminRead } from '../hooks/useAdminRead';
import { operationsSummarySchema } from '../api/adminServices';
import { OperationsAttention } from '../components/overview/OperationsAttention';
import { UserActivity } from '../components/overview/UserActivity';

const metrics = [
  ['totalUsers', 'All users', '/users', PeopleOutlined, 'primary'],
  [
    'feedbackAwaitingReview',
    'Feedback awaiting review',
    '/feedback?status=new',
    ForumOutlined,
    'warning',
  ],
  [
    'activeAnnouncements',
    'Active announcements',
    '/announcements?status=active',
    CampaignOutlined,
    'success',
  ],
  [
    'scheduledAnnouncements',
    'Scheduled announcements',
    '/announcements?status=scheduled',
    ScheduleOutlined,
    'secondary',
  ],
] as const;

export default function OverviewPage() {
  const query = useAdminRead('overview', overviewSchema);
  const attention = useAdminRead('operations/summary', operationsSummarySchema);
  const refresh = () => {
    void query.refetch();
    void attention.refetch();
  };
  return (
    <Page
      eyebrow="Administration"
      title="Overview"
      description="User activity, support requests and service health."
      action={<RefreshButton busy={query.isFetching || attention.isFetching} onClick={refresh} />}
    >
      {query.isSuccess && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(2,minmax(0,1fr))', lg: 'repeat(4,minmax(0,1fr))' },
            gap: { xs: 1.25, sm: 2 },
          }}
        >
          {metrics.map(([key, label, to, Icon, tone]) => (
            <Paper
              key={key}
              variant="outlined"
              sx={{ overflow: 'hidden', '&:hover': { borderColor: 'primary.main' } }}
            >
              <CardActionArea
                component={Link}
                to={to}
                sx={{
                  height: '100%',
                  display: 'flex',
                  gap: 1.25,
                  alignItems: 'stretch',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  p: { xs: 1.6, sm: 2.25 },
                }}
              >
                <Stack
                  direction="row"
                  sx={{ alignItems: 'center', justifyContent: 'space-between' }}
                >
                  <Box
                    sx={{
                      display: 'grid',
                      placeItems: 'center',
                      width: 32,
                      height: 32,
                      borderRadius: '8px',
                      color: tone + '.main',
                      bgcolor: (theme) => alpha(theme.palette[tone].main, 0.11),
                    }}
                  >
                    <Icon fontSize="small" />
                  </Box>
                  <ArrowForward sx={{ fontSize: 17, color: 'text.secondary' }} />
                </Stack>
                <Box>
                  <Typography
                    variant="body2"
                    color="textSecondary"
                    sx={{ fontWeight: 530, minHeight: { xs: 42, sm: 0 } }}
                  >
                    {label}
                  </Typography>
                  <Typography variant="h4" component="div" sx={{ mt: 0.5 }}>
                    {query.data[key].toLocaleString()}
                  </Typography>
                </Box>
              </CardActionArea>
            </Paper>
          ))}
        </Box>
      )}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0,1fr)', lg: 'minmax(0,1.25fr) minmax(0,1fr)' },
          gap: 2,
          alignItems: 'start',
        }}
      >
        {query.isPending ? (
          <Loading />
        ) : query.isError ? (
          <Failure error={query.error} retry={() => void query.refetch()} />
        ) : (
          <UserActivity data={query.data} />
        )}
        {attention.isPending ? (
          <Loading />
        ) : attention.isError ? (
          <Failure error={attention.error} retry={() => void attention.refetch()} />
        ) : (
          <OperationsAttention summary={attention.data} />
        )}
      </Box>
    </Page>
  );
}
