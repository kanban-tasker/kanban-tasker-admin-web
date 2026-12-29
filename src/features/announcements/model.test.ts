import { describe, expect, it } from 'vitest';
import { announcementStatus, validateAnnouncement } from './model';
import type { Announcement, AnnouncementInput } from '../../api/contracts';

const input: AnnouncementInput = {
  title: 'Notice',
  body: 'Maintenance',
  severity: 'info',
  audience: 'all',
  startsAt: '2026-09-18T12:00:00Z',
  endsAt: null,
  dismissible: true,
  actionText: null,
  actionUrl: null,
};
describe('announcement validation', () => {
  it('accepts an open-ended announcement', () => expect(validateAnnouncement(input)).toBeNull());
  it.each(['javascript:alert(1)', 'http://example.com', 'not a URL'])(
    'rejects unsafe action %s',
    (actionUrl) =>
      expect(validateAnnouncement({ ...input, actionText: 'Open', actionUrl })).not.toBeNull(),
  );
  it('requires action text and URL together', () =>
    expect(validateAnnouncement({ ...input, actionText: 'Open' })).not.toBeNull());
  it('rejects reversed scheduling', () =>
    expect(validateAnnouncement({ ...input, endsAt: input.startsAt })).not.toBeNull());
  it('handles the exact expiry boundary', () => {
    const item = { ...input, endsAt: '2026-09-18T13:00:00Z', archivedAt: null } as Announcement;
    expect(announcementStatus(item, Date.parse(item.endsAt!))).toBe('Expired');
  });
  it('prioritizes archived over scheduling', () =>
    expect(announcementStatus({ ...input, archivedAt: input.startsAt } as Announcement)).toBe(
      'Archived',
    ));
});
