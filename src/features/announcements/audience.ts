import { createContext } from 'react';
import type { AdminContext, Announcement } from '../../api/contracts';

type Mode = NonNullable<AdminContext['announcementAudienceMode']>;
type Audience = Announcement['audience'];

export const AnnouncementAudienceContext = createContext<Mode>('managed');

export function announcementAudienceMode(context: AdminContext): Mode {
  if (context.billingEnabled === false) return 'allOnly';
  // Older managed servers did not send the audience mode.
  return context.announcementAudienceMode ?? 'managed';
}

export function audienceName(audience: Audience, mode: Mode) {
  if (audience === 'all') return 'Everyone';
  if (audience === 'free') return 'Free';
  // "personal" is the existing API key for every non-free plan.
  return mode === 'managed' ? 'Personal' : 'Paid';
}

export function audienceLabel(audience: Audience, mode: Mode) {
  const name = audienceName(audience, mode);
  return audience === 'all' ? name : name + ' users';
}

export function audienceOptions(mode: Mode, saved?: Audience): Audience[] {
  if (mode !== 'allOnly') return ['all', 'free', 'personal'];
  return saved && saved !== 'all' ? ['all', saved] : ['all'];
}
