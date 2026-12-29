import { Alert, Box, Button } from '@mui/material';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { request } from '../../api/client';
import { downloadSchema } from '../../api/contracts';
import { Failure } from '../../components/Page';

export function FeedbackScreenshot({
  feedbackId,
  id,
  name,
}: {
  feedbackId: number;
  id: number;
  name: string;
}) {
  const [url, setUrl] = useState<string>();
  const [imageError, setImageError] = useState(false);
  const action = useMutation({
    mutationFn: () =>
      request('feedback/' + feedbackId + '/attachments/' + id + '/download-link', downloadSchema, {
        method: 'POST',
      }),
    onSuccess: (result) => {
      setImageError(false);
      const url = new URL(result.downloadUrl);
      if (
        url.protocol === 'https:' ||
        (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))
      )
        setUrl(url.href);
    },
  });

  return (
    <Box>
      {imageError && (
        <Alert severity="warning">
          The screenshot link expired or the image is unavailable. Select View to request a fresh
          link.
        </Alert>
      )}
      {action.error && <Failure error={action.error} />}
      <Button
        onClick={() => action.mutate()}
        disabled={action.isPending}
        sx={{ maxWidth: '100%', overflowWrap: 'anywhere' }}
      >
        {action.isPending ? 'Loading…' : 'View'} {name}
      </Button>
      {url && (
        <Box
          component="img"
          src={url}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => {
            setUrl(undefined);
            setImageError(true);
          }}
          sx={{ display: 'block', maxWidth: '100%', maxHeight: 500, borderRadius: 2, mt: 2 }}
        />
      )}
    </Box>
  );
}
