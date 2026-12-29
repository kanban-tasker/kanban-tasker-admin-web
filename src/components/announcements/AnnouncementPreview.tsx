import { Alert, AlertTitle, Box, Stack, Typography } from '@mui/material';
import type { Announcement } from '../../api/contracts';
import { Surface } from '../Page';

type Props = {
  title: string;
  body: string;
  severity: Announcement['severity'];
  actionText: string;
  audience: string;
  dismissible: boolean;
};

export function AnnouncementPreview({
  title,
  body,
  severity,
  actionText,
  audience,
  dismissible,
}: Props) {
  return (
    <Stack
      spacing={2}
      sx={{ position: { lg: 'sticky' }, top: 88, gridColumn: { lg: 2 }, gridRow: { lg: '1 / 3' } }}
    >
      <Surface>
        <Box
          sx={{
            p: { xs: 2, sm: 2.5 },
          }}
        >
          <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 650 }}>
            Banner preview
          </Typography>
          <Typography variant="body2" color="textSecondary">
            {audience} · {dismissible ? 'Dismissible' : 'Pinned'}
          </Typography>
          <Alert
            role="region"
            aria-label="Announcement preview"
            tabIndex={0}
            severity={severity === 'critical' ? 'error' : severity}
            sx={{
              mt: 2,
              alignItems: 'flex-start',
              overflowWrap: 'anywhere',
              maxHeight: '45vh',
              overflowY: 'auto',
            }}
          >
            <AlertTitle>{title.trim() || 'Your announcement title'}</AlertTitle>
            <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
              {body.trim() || 'Your message will appear here.'}
            </Typography>
            {actionText.trim() && (
              <Typography
                variant="body2"
                sx={{ mt: 1, fontWeight: 650, textDecoration: 'underline' }}
              >
                {actionText.trim()}
              </Typography>
            )}
          </Alert>
          <Typography variant="body2" color="textSecondary" sx={{ mt: 2 }}>
            Clients show the highest-priority eligible banner on refresh. Publishing won’t send a
            push notification.
          </Typography>
        </Box>
      </Surface>
      <Alert severity="info">
        Editing keeps existing dismissals. Create a new announcement to reach users who already
        dismissed this one.
      </Alert>
    </Stack>
  );
}
