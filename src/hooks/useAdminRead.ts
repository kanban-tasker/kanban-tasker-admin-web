import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import type { z } from 'zod';
import { queryString, request } from '../api/client';

export function useAdminRead<T>(path: string, schema: z.ZodType<T>) {
  return useQuery({
    queryKey: ['admin-read', path],
    queryFn: ({ signal }) => request(path, schema, { signal }),
    refetchOnWindowFocus: false,
    retry: false,
  });
}

export function useReadFilters() {
  const [params, setParams] = useSearchParams();
  const apply = (values: Record<string, string>) => {
    const next = new URLSearchParams(params);
    next.delete('cursor');
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next);
  };
  const page = (cursor: string | null) => {
    const next = new URLSearchParams(params);
    if (cursor) next.set('cursor', cursor);
    else next.delete('cursor');
    setParams(next);
  };
  return { params, apply, page };
}

export function readQuery(params: URLSearchParams, keys: string[]) {
  return queryString(Object.fromEntries(keys.map((key) => [key, params.get(key) ?? undefined])));
}
