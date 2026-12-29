import { useQuery } from '@tanstack/react-query';
import { buildInfoSchema } from '../api/adminServices';

export function useFrontendBuild() {
  return useQuery({
    queryKey: ['frontend-build'],
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: async ({ signal }) => {
      const response = await fetch('/build-info.json', {
        credentials: 'same-origin',
        cache: 'no-store',
        signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]),
      });
      if (!response.ok) throw new Error('The served frontend version is unavailable.');
      return buildInfoSchema.parse(await response.json());
    },
  });
}
