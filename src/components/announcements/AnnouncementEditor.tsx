import ArrowBack from '@mui/icons-material/ArrowBack';
import { useContext } from 'react';
import { AnnouncementPreview } from './AnnouncementPreview';
import { useAnnouncementEditor } from '../../hooks/useAnnouncementEditor';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Link, useSearchParams } from 'react-router';
import { type Announcement } from '../../api/contracts';
import { DateLabel, Failure, Page, Surface } from '../../components/Page';
import { config } from '../../config/runtime';
import {
  AnnouncementAudienceContext,
  audienceLabel,
  audienceOptions,
} from '../../features/announcements/audience';

export function AnnouncementEditor({ initial }: { initial?: Announcement }) {
  const [params] = useSearchParams();
  const {
    title,
    setTitle,
    body,
    setBody,
    severity,
    setSeverity,
    audience,
    setAudience,
    starts,
    setStarts,
    ends,
    setEnds,
    dismissible,
    setDismissible,
    actionText,
    setActionText,
    actionUrl,
    setActionUrl,
    validation,
    confirmation,
    setConfirmation,
    mutation,
    archive,
    payload,
    busy,
    disabled,
    submit,
  } = useAnnouncementEditor(initial);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const mode = useContext(AnnouncementAudienceContext);
  const options = audienceOptions(mode, initial?.audience);
  const label = audienceLabel(audience, mode);
  // The server context can refresh while a draft or confirmation is open.
  const unavailable = !options.includes(audience);
  return (
    <Page
      eyebrow="Announcement editor"
      title={
        initial?.archivedAt
          ? 'Archived announcement'
          : initial
            ? 'Edit announcement'
            : 'New announcement'
      }
      description={
        initial?.archivedAt
          ? 'Review the original banner, audience and schedule.'
          : 'Write a clear message, choose its audience, and preview the banner.'
      }
      action={
        <Button
          component={Link}
          to={{ pathname: '/announcements', search: params.toString() }}
          startIcon={<ArrowBack />}
        >
          Back to announcements
        </Button>
      }
    >
      {initial?.archivedAt && (
        <Alert severity="info">
          This announcement is archived. Create a new announcement to publish again.
        </Alert>
      )}
      <Box
        component="form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!unavailable) submit();
        }}
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0,1fr)', lg: 'minmax(0,1.35fr) minmax(0,1fr)' },
          gap: 2,
          alignItems: 'start',
        }}
      >
        <Surface>
          <Stack
            spacing={2}
            sx={{
              p: { xs: 2, sm: 2.5 },
              overflowWrap: 'anywhere',
            }}
          >
            <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 650 }}>
              Banner content
            </Typography>
            <TextField
              label="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              disabled={disabled}
              slotProps={{ htmlInput: { maxLength: 160 } }}
              helperText={title.length + '/160'}
            />
            <TextField
              label="Message"
              multiline
              minRows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              required
              disabled={disabled}
              slotProps={{ htmlInput: { maxLength: 2000 } }}
              helperText={body.length + '/2,000 · Plain text'}
            />
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              sx={{
                gap: 2,
              }}
            >
              <TextField
                select
                label="Severity"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as Announcement['severity'])}
                disabled={disabled}
                fullWidth
              >
                {['info', 'warning', 'critical'].map((x) => (
                  <MenuItem key={x} value={x}>
                    {x[0].toUpperCase() + x.slice(1)}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="Audience"
                value={audience}
                onChange={(e) => setAudience(e.target.value as Announcement['audience'])}
                disabled={disabled || (options.length === 1 && !unavailable)}
                error={unavailable}
                helperText={
                  unavailable
                    ? 'This audience is unavailable. Choose a different audience.'
                    : mode === 'allOnly' && audience !== 'all'
                      ? 'Billing is off. The saved audience stays unchanged unless you select Everyone.'
                      : undefined
                }
                fullWidth
              >
                {unavailable && (
                  <MenuItem value={audience} disabled>
                    {label}
                  </MenuItem>
                )}
                {options.map((key) => (
                  <MenuItem key={key} value={key}>
                    {audienceLabel(key, mode)}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
            <FormControlLabel
              control={
                <Checkbox
                  checked={dismissible}
                  onChange={(e) => setDismissible(e.target.checked)}
                  disabled={disabled}
                />
              }
              label="Allow users to dismiss this announcement"
            />
            <Divider />
            <Box>
              <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 650 }}>
                Schedule
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Times shown in {timeZone} and saved in UTC.
              </Typography>
            </Box>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 245px), 1fr))',
                gap: 2,
              }}
            >
              <TextField
                type="datetime-local"
                label="Starts"
                value={starts}
                onChange={(e) => setStarts(e.target.value)}
                required
                disabled={disabled}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <TextField
                type="datetime-local"
                label="Ends (optional)"
                value={ends}
                onChange={(e) => setEnds(e.target.value)}
                disabled={disabled}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Box>
            <Divider />
            <Box>
              <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 650 }}>
                Optional link
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Add a button label and a secure destination together.
              </Typography>
            </Box>
            <TextField
              label="Action text (optional)"
              value={actionText}
              onChange={(e) => setActionText(e.target.value)}
              disabled={disabled}
              slotProps={{ htmlInput: { maxLength: 80 } }}
            />
            <TextField
              label="Action URL (HTTPS)"
              value={actionUrl}
              onChange={(e) => setActionUrl(e.target.value)}
              disabled={disabled}
              slotProps={{ htmlInput: { maxLength: 500 } }}
            />
          </Stack>
        </Surface>
        <AnnouncementPreview
          title={title}
          body={body}
          severity={severity}
          actionText={actionText}
          audience={label}
          dismissible={dismissible}
        />
        <Stack spacing={1.5}>
          {validation && <Alert severity="error">{validation}</Alert>}
          {mutation.error && <Failure error={mutation.error} />}
          <Stack direction="row" sx={{ flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
            <Button variant="contained" type="submit" disabled={disabled || unavailable}>
              {busy ? 'Saving…' : initial ? 'Save changes' : 'Publish announcement'}
            </Button>
            {initial && !initial.archivedAt && (
              <Button color="warning" disabled={busy} onClick={() => setConfirmation('archive')}>
                Archive
              </Button>
            )}
          </Stack>
        </Stack>
      </Box>
      <Dialog
        fullWidth
        maxWidth="xs"
        open={confirmation !== null}
        onClose={() => {
          if (!busy) setConfirmation(null);
        }}
      >
        <DialogTitle>
          {confirmation === 'archive' ? 'Archive announcement?' : 'Confirm publication'}
        </DialogTitle>
        <DialogContent sx={{ overflowWrap: 'anywhere' }}>
          <Typography sx={{ fontWeight: 600, mb: 1 }}>
            {confirmation === 'archive' ? initial?.title : title.trim()}
          </Typography>
          {confirmation === 'archive' ? (
            <Typography variant="body2">
              This banner will stop appearing in {config.environment} after clients refresh.
            </Typography>
          ) : (
            <Box
              component="dl"
              sx={{
                display: 'grid',
                gridTemplateColumns: 'auto minmax(0,1fr)',
                gap: 1,
                typography: 'body2',
                my: 2,
                '& dt': { color: 'text.secondary' },
                '& dd': { m: 0 },
              }}
            >
              <dt>Environment</dt>
              <dd>{config.environment}</dd>
              <dt>Audience</dt>
              <dd>{label}</dd>
              <dt>Starts</dt>
              <dd>
                <DateLabel value={starts} />
              </dd>
              <dt>Ends</dt>
              <dd>{ends ? <DateLabel value={ends} /> : 'No end date'}</dd>
              <dt>Time zone</dt>
              <dd>{timeZone}</dd>
              {actionUrl.trim() && (
                <>
                  <dt>Link</dt>
                  <dd>{actionUrl.trim()}</dd>
                </>
              )}
            </Box>
          )}
          {archive.error && <Failure error={archive.error} />}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmation(null)} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color={confirmation === 'archive' ? 'warning' : 'primary'}
            disabled={busy || (confirmation === 'save' && unavailable)}
            onClick={() => {
              if (confirmation === 'archive') archive.mutate();
              else {
                setConfirmation(null);
                mutation.mutate(payload());
              }
            }}
          >
            {confirmation === 'archive' ? 'Archive' : 'Confirm'}
          </Button>
        </DialogActions>
      </Dialog>
    </Page>
  );
}
