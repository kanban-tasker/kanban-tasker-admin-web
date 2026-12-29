import { Box } from '@mui/material';
import { useState } from 'react';
import { triageSchema } from '../../api/adminServices';
import { useAdminRead } from '../../hooks/useAdminRead';
import { Failure, Loading, Surface } from '../Page';
import { FeedbackTriageForm } from './FeedbackTriageForm';

export function FeedbackTriagePanel({ id }: { id: number }) {
  const query = useAdminRead(`feedback/${id}/triage`, triageSchema);
  const [generation, setGeneration] = useState(0);
  const reload = async () => {
    const result = await query.refetch();
    if (result.isSuccess) setGeneration((value) => value + 1);
  };
  return (
    <Surface>
      <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
        {query.isError && query.data && <Failure error={query.error} retry={() => void reload()} />}
        {query.isPending ? (
          <Loading />
        ) : !query.data ? (
          <Failure error={query.error} retry={() => void query.refetch()} />
        ) : (
          <FeedbackTriageForm
            key={`${id}:${generation}`}
            initial={query.data}
            reload={() => void reload()}
          />
        )}
      </Box>
    </Surface>
  );
}
