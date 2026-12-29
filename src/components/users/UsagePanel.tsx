import { Alert, Box, LinearProgress, Typography } from '@mui/material';
import { limitsSchema, usageSchema } from '../../api/observability';
import { Failure, Loading } from '../Page';
import { Details } from '../admin/Details';
import { RefreshButton } from '../admin/ReadControls';
import { useAdminRead } from '../../hooks/useAdminRead';
import { AccountPanel } from './AccountPanel';

export function formatBytes(value: number) {
  return `${(value / 1024 / 1024).toLocaleString(undefined, { maximumFractionDigits: 2 })} MiB`;
}

export function UsagePanel({ id }: { id: string }) {
  const usage = useAdminRead(`users/${id}/usage`, usageSchema);
  const limits = useAdminRead(`users/${id}/limits`, limitsSchema);
  const known = !limits.isError && limits.data && limits.data.state !== 'unavailable';
  const limitText = (value: number | null | undefined) =>
    !known ? 'Unavailable' : value == null ? 'Unlimited' : value.toLocaleString();
  const storage = known ? limits.data?.storageLimitBytes : null;
  return (
    <AccountPanel
      title="Usage and limits"
      action={
        <RefreshButton
          busy={usage.isFetching || limits.isFetching}
          onClick={() => {
            void usage.refetch();
            void limits.refetch();
          }}
        />
      }
    >
      {limits.isPending ? (
        <Typography sx={{ px: 2.5, pt: 2 }}>Loading limits…</Typography>
      ) : limits.isError || limits.data?.state === 'unavailable' ? (
        <Alert severity="warning" sx={{ mx: 2, mt: 2 }}>
          Limits are unavailable.{' '}
          {usage.isSuccess ? 'Local usage remains visible.' : 'Usage is loaded independently.'}
        </Alert>
      ) : limits.data?.state === 'disabled' ? (
        <Alert severity="info" sx={{ mx: 2, mt: 2 }}>
          Storage limits are set by the server administrator.
        </Alert>
      ) : null}
      {usage.isSuccess && storage != null && storage > 0 && (
        <Box sx={{ px: { xs: 2, sm: 2.5 }, pt: 2 }}>
          <Typography variant="caption" color="textSecondary">
            Storage in use, including pending uploads
          </Typography>
          <LinearProgress
            variant="determinate"
            aria-label="Storage in use, including pending uploads"
            value={Math.min(
              100,
              ((usage.data.usedBytes + usage.data.reservedBytes) / storage) * 100,
            )}
            sx={{ mt: 0.75, height: 6, borderRadius: 1, bgcolor: 'action.selected' }}
          />
        </Box>
      )}
      {usage.isPending ? (
        <Loading />
      ) : usage.isError ? (
        <Failure error={usage.error} />
      ) : (
        <Details
          rows={[
            ['Storage used', formatBytes(usage.data.usedBytes)],
            ['Pending uploads', formatBytes(usage.data.reservedBytes)],
            [
              'Storage limit',
              !known ? 'Unavailable' : storage == null ? 'Unlimited' : formatBytes(storage),
            ],
            [
              'Remaining capacity',
              !known
                ? 'Unavailable'
                : storage == null
                  ? 'Unlimited'
                  : formatBytes(
                      Math.max(0, storage - usage.data.usedBytes - usage.data.reservedBytes),
                    ),
            ],
            [
              'Attachments',
              !known ? 'Unavailable' : limits.data?.attachmentsEnabled ? 'Enabled' : 'Not included',
            ],
            [
              'Active boards',
              `${usage.data.activeBoards.toLocaleString()} / ${limitText(limits.data?.maxBoards)}`,
            ],
            [
              'Active tasks',
              `${usage.data.activeTasks.toLocaleString()} / ${limitText(limits.data?.maxTasks)}`,
            ],
          ]}
        />
      )}
      <Typography
        variant="caption"
        color="textSecondary"
        sx={{ display: 'block', px: { xs: 2, sm: 2.5 }, pb: 2 }}
      >
        Board and task usage includes active content across workspace memberships. Archived content
        and archived parents are excluded. Storage is charged to the uploader.
      </Typography>
    </AccountPanel>
  );
}
