import { Alert, Box, Paper, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import type { DeploymentActivity } from '../../api/adminServices';
import { Loading } from '../Page';
import { UtcDate } from '../admin/ReadControls';

function Metric({
  title,
  children,
  detail,
}: {
  title: string;
  children: ReactNode;
  detail: string;
}) {
  return (
    <Paper variant="outlined" sx={{ p: 2.1 }}>
      <Typography component="h3" variant="subtitle2" color="textSecondary">
        {title}
      </Typography>
      <Typography component="p" variant="h5" sx={{ my: 0.75 }}>
        {children}
      </Typography>
      <Typography color="textSecondary" variant="body2">
        {detail}
      </Typography>
    </Paper>
  );
}

function waitingTime(seconds: number) {
  if (seconds < 60) return 'under a minute';
  const minutes = Math.floor(seconds / 60);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export function DeploymentActivityPanel({
  activity,
  loading,
}: {
  activity?: DeploymentActivity;
  loading: boolean;
}) {
  return (
    <Stack component="section" aria-labelledby="deployment-activity" spacing={1.5}>
      <Typography id="deployment-activity" component="h2" variant="h5">
        Deployment activity
      </Typography>
      {loading ? (
        <Loading />
      ) : !activity ? (
        <Alert severity="warning">Deployment activity is unavailable. Refresh to try again.</Alert>
      ) : (
        <>
          <Typography variant="body2" color="textSecondary">
            Checked at <UtcDate value={activity.assessedAt} />
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gap: 2,
              gridTemplateColumns: { xs: '1fr', lg: 'repeat(3, minmax(0, 1fr))' },
            }}
          >
            <Metric
              title="Accounts seen"
              detail="Based on last seen. Includes accounts that went offline."
            >
              {activity.accountsSeen30Minutes} in the last 30 min
            </Metric>
            <Metric
              title="Scheduled reminders"
              detail={`${activity.remindersNextTwoHours} total in the next 2 hours, including the first hour.`}
            >
              {activity.remindersNextHour} in the next hour
            </Metric>
            <Metric
              title="Worker backlog"
              detail="Reminders, workspace exports and attachment cleanup."
            >
              {activity.processing} processing, {activity.overdue} overdue
              {activity.oldestOverdueSeconds !== null && (
                <Typography component="span" variant="body2" sx={{ display: 'block' }}>
                  Oldest overdue: {waitingTime(activity.oldestOverdueSeconds)}
                </Typography>
              )}
            </Metric>
          </Box>
        </>
      )}
    </Stack>
  );
}
