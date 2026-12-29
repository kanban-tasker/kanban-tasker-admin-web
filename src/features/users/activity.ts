import type { ActivityFilter } from '../../api/contracts';

export const establishedPeriods = {
  establishedWeek: '7',
  establishedMonth: '30',
} as const;

export type SummaryFilter = ActivityFilter | keyof typeof establishedPeriods;

export function activityWindow(value: string | null): ActivityFilter {
  return value === '7' || value === '30' ? value : '';
}

export function selectedActivity(active: ActivityFilter, olderThan: ActivityFilter): SummaryFilter {
  if (active === '7' && olderThan === active) return 'establishedWeek';
  if (active === '30' && olderThan === active) return 'establishedMonth';
  return active;
}

export function establishedDays(filter: SummaryFilter): ActivityFilter {
  return filter === 'establishedWeek' || filter === 'establishedMonth'
    ? establishedPeriods[filter]
    : '';
}
