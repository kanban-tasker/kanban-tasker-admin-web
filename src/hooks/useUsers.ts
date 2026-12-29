import { useQuery } from '@tanstack/react-query';
import { queryString, request } from '../api/client';
import { usersPageSchema, usersSummarySchema } from '../api/contracts';
import type { ActivityFilter } from '../api/contracts';
import type { PlatformFilter } from '../features/users/platforms';

export function useUsers(filters: {
  search: string;
  activeWithinDays: ActivityFilter;
  cursor?: number;
  createdWithinDays: ActivityFilter;
  createdMoreThanDays: ActivityFilter;
  signupPlatform: PlatformFilter;
  lastSignInPlatform: PlatformFilter;
  lastActivePlatform: PlatformFilter;
}) {
  return useQuery({
    queryKey: ['users', filters],
    queryFn: ({ signal }) => request('users' + queryString(filters), usersPageSchema, { signal }),
  });
}

export function useUsersSummary() {
  return useQuery({
    queryKey: ['users-summary'],
    queryFn: ({ signal }) => request('users/summary', usersSummarySchema, { signal }),
  });
}
