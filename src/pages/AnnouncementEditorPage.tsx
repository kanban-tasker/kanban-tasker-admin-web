import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';
import { request } from '../api/client';
import { announcementSchema } from '../api/contracts';
import { AnnouncementEditor } from '../components/announcements/AnnouncementEditor';
import { Failure, Loading } from '../components/Page';

export default function AnnouncementEditorPage() {
  const { id } = useParams();
  const query = useQuery({
    queryKey: ['announcement', id],
    queryFn: ({ signal }) => request('announcements/' + id, announcementSchema, { signal }),
    enabled: Boolean(id),
  });
  if (!id) return <AnnouncementEditor />;
  if (query.isPending) return <Loading />;
  if (query.isError) return <Failure error={query.error} retry={() => void query.refetch()} />;
  return <AnnouncementEditor key={id} initial={query.data} />;
}
