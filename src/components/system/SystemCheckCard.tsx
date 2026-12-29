import { Chip, Paper, Stack, Typography } from '@mui/material';
import type { SystemCheck } from '../../api/adminServices';
import { UtcDate } from '../admin/ReadControls';

const labels: Record<string, string> = {
  api: 'API instance',
  database: 'Database',
  billing: 'Billing',
  attachment_storage: 'Attachment storage',
  hosting_mode: 'Hosting configuration',
  fcm_authority: 'FCM configuration',
};

function describeCheck(check: SystemCheck, startupValidationDisabled: boolean): string {
  if (startupValidationDisabled) {
    return 'The API did not run its FCM credential check at startup. This does not indicate whether push notifications are enabled or working.';
  }

  if (check.key === 'fcm_authority') {
    return 'This check validates startup credentials. It cannot confirm notification delivery.';
  }

  if (check.key === 'hosting_mode') {
    return 'Shows the API hosting mode. Availability is checked separately.';
  }

  if (check.kind === 'configuration') {
    return 'Checks configuration only. Connectivity is unverified.';
  }

  return check.kind === 'instance'
    ? 'The API instance that answered this request.'
    : 'A bounded, read-only dependency check.';
}

export function SystemCheckCard({ check }: { check: SystemCheck }) {
  const startupValidationDisabled =
    check.key === 'fcm_authority' &&
    check.state === 'disabled' &&
    check.code === 'check_not_enabled';

  return (
    <Paper variant="outlined" sx={{ p: 2.25, minWidth: 0, overflowWrap: 'anywhere' }}>
      <Stack spacing={1.25}>
        <Stack
          direction="row"
          sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}
        >
          <Typography variant="h6">{labels[check.key] ?? check.key}</Typography>
          <Chip
            size="small"
            label={startupValidationDisabled ? 'Startup validation disabled' : check.state}
            color={
              check.state === 'unavailable' || check.state === 'misconfigured'
                ? 'warning'
                : check.state === 'available'
                  ? 'success'
                  : 'default'
            }
            variant="outlined"
            sx={{ height: 'auto', minHeight: 24, '& .MuiChip-label': { whiteSpace: 'normal' } }}
          />
        </Stack>
        <Typography variant="body2" color="textSecondary">
          {describeCheck(check, startupValidationDisabled)}
        </Typography>
        {check.code && !startupValidationDisabled && (
          <Typography variant="body2">{check.code.replaceAll('_', ' ')}</Typography>
        )}
        <Typography variant="caption" color="textSecondary">
          Checked: <UtcDate value={check.checkedAt} />
        </Typography>
      </Stack>
    </Paper>
  );
}
