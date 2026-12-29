import type { Announcement, AnnouncementInput } from '../../api/contracts';

export function announcementStatus(item: Announcement, now = Date.now()) {
  if (item.archivedAt) return 'Archived';
  if (Date.parse(item.startsAt) > now) return 'Scheduled';
  if (item.endsAt && Date.parse(item.endsAt) <= now) return 'Expired';
  return 'Active';
}

export function localDate(value: string | null) {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function validateAnnouncement(value: AnnouncementInput): string | null {
  if (!value.title.trim() || !value.body.trim()) return 'Title and message are required.';
  if (value.title.length > 160 || value.body.length > 2000)
    return 'Keep the title within 160 characters and message within 2,000 characters.';
  if (!Number.isFinite(Date.parse(value.startsAt))) return 'Choose a valid start date.';
  if (
    value.endsAt &&
    (!Number.isFinite(Date.parse(value.endsAt)) ||
      Date.parse(value.endsAt) <= Date.parse(value.startsAt))
  )
    return 'End time must be after start time.';
  if (Boolean(value.actionText?.trim()) !== Boolean(value.actionUrl?.trim()))
    return 'Provide both action text and an action URL, or leave both empty.';
  if ((value.actionText?.length ?? 0) > 80 || (value.actionUrl?.length ?? 0) > 500)
    return 'Action text or URL is too long.';
  if (value.actionUrl) {
    try {
      if (new URL(value.actionUrl).protocol !== 'https:') return 'Action links must use HTTPS.';
    } catch {
      return 'Enter a valid HTTPS action URL.';
    }
  }
  return null;
}
