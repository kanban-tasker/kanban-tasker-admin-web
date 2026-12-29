import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { request } from '../api/client';
import { announcementSchema, type Announcement, type AnnouncementInput } from '../api/contracts';
import { localDate, validateAnnouncement } from '../features/announcements/model';

export function useAnnouncementEditor(initial?: Announcement) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [body, setBody] = useState(initial?.body ?? '');
  const [severity, setSeverity] = useState<Announcement['severity']>(initial?.severity ?? 'info');
  const [audience, setAudience] = useState<Announcement['audience']>(initial?.audience ?? 'all');
  const [starts, setStarts] = useState(localDate(initial?.startsAt ?? new Date().toISOString()));
  const [ends, setEnds] = useState(localDate(initial?.endsAt ?? null));
  const [dismissible, setDismissible] = useState(initial?.dismissible ?? true);
  const [actionText, setActionText] = useState(initial?.actionText ?? '');
  const [actionUrl, setActionUrl] = useState(initial?.actionUrl ?? '');
  const [validation, setValidation] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<'save' | 'archive' | null>(null);
  const mutation = useMutation({
    mutationFn: (value: AnnouncementInput) =>
      request('announcements' + (initial ? '/' + initial.id : ''), announcementSchema, {
        method: initial ? 'PATCH' : 'POST',
        body: value,
      }),
    onSuccess: (saved) => {
      setConfirmation(null);
      client.setQueryData(['announcement', String(saved.id)], saved);
      void client.invalidateQueries({ queryKey: ['announcements'] });
      void client.invalidateQueries({ queryKey: ['announcement'] });
      navigate('/announcements');
    },
  });
  const archive = useMutation({
    mutationFn: () =>
      request('announcements/' + initial?.id + '/archive', announcementSchema, { method: 'POST' }),
    onSuccess: (saved) => {
      setConfirmation(null);
      client.setQueryData(['announcement', String(saved.id)], saved);
      void client.invalidateQueries({ queryKey: ['announcements'] });
      navigate('/announcements');
    },
  });
  const payload = (): AnnouncementInput => ({
    title: title.trim(),
    body: body.trim(),
    severity,
    audience,
    startsAt:
      starts && Number.isFinite(new Date(starts).getTime()) ? new Date(starts).toISOString() : '',
    endsAt: ends && Number.isFinite(new Date(ends).getTime()) ? new Date(ends).toISOString() : null,
    dismissible,
    actionText: actionText.trim() || null,
    actionUrl: actionUrl.trim() || null,
  });
  const busy = mutation.isPending || archive.isPending;
  const disabled = busy || Boolean(initial?.archivedAt);
  const submit = () => {
    const value = payload();
    const error = validateAnnouncement(value);
    setValidation(error);
    if (!error) setConfirmation('save');
  };

  return {
    title,
    setTitle,
    body,
    setBody,
    severity,
    setSeverity,
    audience,
    setAudience,
    starts,
    setStarts,
    ends,
    setEnds,
    dismissible,
    setDismissible,
    actionText,
    setActionText,
    actionUrl,
    setActionUrl,
    validation,
    confirmation,
    setConfirmation,
    mutation,
    archive,
    payload,
    busy,
    disabled,
    submit,
  };
}
