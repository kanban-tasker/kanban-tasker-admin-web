import { Alert, Box, Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { triageSchema, type FeedbackTriage } from '../../api/adminServices';
import { ApiError, request } from '../../api/client';
import { UtcDate } from '../admin/ReadControls';
import { Failure } from '../Page';

export function FeedbackTriageForm({
  initial,
  reload,
}: {
  initial: FeedbackTriage;
  reload: () => void;
}) {
  const client = useQueryClient();
  const [status, setStatus] = useState(initial.status);
  const [priority, setPriority] = useState(initial.priority);
  const [note, setNote] = useState(initial.resolutionNote ?? '');
  const [duplicate, setDuplicate] = useState(initial.duplicateOfId?.toString() ?? '');
  const [issue, setIssue] = useState(initial.githubIssueUrl ?? '');
  const [saved, setSaved] = useState(false);
  const [revision, setRevision] = useState(initial.revision);
  const mutation = useMutation({
    retry: false,
    mutationFn: () =>
      request(`feedback/${initial.feedbackId}/triage`, triageSchema, {
        method: 'PATCH',
        body: {
          expectedRevision: revision,
          status,
          priority,
          resolutionNote: note || null,
          duplicateOfId: duplicate ? Number(duplicate) : null,
          githubIssueUrl: issue || null,
        },
      }),
    onSuccess: (result) => {
      setRevision(result.revision);
      setStatus(result.status);
      setSaved(true);
      client.setQueryData(['admin-read', `feedback/${initial.feedbackId}/triage`], result);
      void client.invalidateQueries({ queryKey: ['feedback'] });
      void client.invalidateQueries({ queryKey: ['feedback-detail', String(initial.feedbackId)] });
      void client.invalidateQueries({ queryKey: ['admin-read', 'overview'] });
    },
  });
  const conflict = mutation.error instanceof ApiError && mutation.error.status === 409;
  const current = mutation.data ?? initial;
  return (
    <Stack
      component="form"
      spacing={2}
      onChange={() => setSaved(false)}
      onSubmit={(event) => {
        event.preventDefault();
        if (!mutation.isPending) mutation.mutate();
      }}
    >
      <Box>
        <Typography variant="h6" component="h2">
          Triage
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Notes and issue links stay internal. Customers won’t see them in replies or support
          emails.
        </Typography>
      </Box>
      {mutation.error && <Failure error={mutation.error} />}
      {conflict && (
        <Alert severity="warning" action={<Button onClick={reload}>Load current triage</Button>}>
          Your draft is still here. Copy anything you want to keep before loading the current saved
          triage.
        </Alert>
      )}
      {saved && <Alert severity="success">Triage saved.</Alert>}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 1.5 }}>
        <TextField
          select
          label="Status"
          disabled={mutation.isPending}
          value={status}
          onChange={(event) => {
            setSaved(false);
            setStatus(event.target.value as FeedbackTriage['status']);
          }}
          sx={{ textTransform: 'capitalize' }}
        >
          {['new', 'reviewed', 'closed'].map((value) => (
            <MenuItem key={value} value={value} sx={{ textTransform: 'capitalize' }}>
              {value}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label="Priority"
          disabled={mutation.isPending}
          value={priority}
          onChange={(event) => {
            setSaved(false);
            setPriority(event.target.value as FeedbackTriage['priority']);
          }}
          sx={{ textTransform: 'capitalize' }}
        >
          {['low', 'normal', 'high', 'urgent'].map((value) => (
            <MenuItem key={value} value={value} sx={{ textTransform: 'capitalize' }}>
              {value}
            </MenuItem>
          ))}
        </TextField>
      </Box>
      <TextField
        label="Resolution note"
        disabled={mutation.isPending}
        multiline
        minRows={4}
        value={note}
        onChange={(event) => setNote(event.target.value)}
        slotProps={{ htmlInput: { maxLength: 4000 } }}
        helperText={`${note.length.toLocaleString()} / 4,000 characters · Plain text`}
      />
      <TextField
        label="Duplicate of submission ID"
        disabled={mutation.isPending}
        value={duplicate}
        onChange={(event) => setDuplicate(event.target.value)}
        slotProps={{ htmlInput: { inputMode: 'numeric', pattern: '[1-9][0-9]*' } }}
        helperText="Linking a duplicate closes this submission. To reopen it, clear the link and change the status."
      />
      {current.duplicateOfId !== null &&
        (current.duplicateTargetAvailable ? (
          <Button
            component={Link}
            to={`/feedback/${current.duplicateOfId}`}
            sx={{ alignSelf: 'flex-start' }}
          >
            View original #{current.duplicateOfId}
          </Button>
        ) : (
          <Alert severity="info">
            Original #{current.duplicateOfId} is unavailable. Its reference is retained.
          </Alert>
        ))}
      {current.duplicateCount > 0 && (
        <Button
          component={Link}
          to={`/feedback?duplicateOfId=${initial.feedbackId}`}
          sx={{ alignSelf: 'flex-start' }}
        >
          View duplicates ({current.duplicateCount})
        </Button>
      )}
      <TextField
        label="GitHub issue URL"
        disabled={mutation.isPending}
        type="url"
        value={issue}
        onChange={(event) => setIssue(event.target.value)}
        placeholder="https://github.com/owner/repository/issues/123"
        helperText="Use a GitHub issue link. This won’t create a preview or post a comment."
      />
      {current.githubIssueUrl && (
        <Button
          component="a"
          href={current.githubIssueUrl}
          target="_blank"
          rel="noopener noreferrer"
          sx={{ alignSelf: 'flex-start' }}
        >
          Open linked GitHub issue
        </Button>
      )}
      {current.updatedAt && (
        <Typography variant="caption" color="textSecondary" sx={{ overflowWrap: 'anywhere' }}>
          Last saved: <UtcDate value={current.updatedAt} /> · Operator {current.updatedBy}
        </Typography>
      )}
      <Button
        type="submit"
        variant="contained"
        disabled={mutation.isPending || conflict}
        sx={{ alignSelf: 'flex-start' }}
      >
        {mutation.isPending ? 'Saving…' : 'Save triage'}
      </Button>
    </Stack>
  );
}
