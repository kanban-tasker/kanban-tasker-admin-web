import { Link } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import type { AuditEvent } from '../../api/observability';

export function auditTargetPath(event: Pick<AuditEvent, 'targetType' | 'targetKey'>) {
  const { targetType, targetKey } = event;
  if (!targetType || !targetKey) return null;
  const routes: Record<string, string> = {
    user: '/users/',
    announcement: '/announcements/',
    feedback: '/feedback/',
    audit: '/audit/',
    reminders: '/operations/reminders/',
    'push-deliveries': '/operations/push-deliveries/',
    exports: '/operations/exports/',
    'attachment-cleanup': '/operations/attachment-cleanup/',
  };
  return routes[targetType] ? routes[targetType] + encodeURIComponent(targetKey) : null;
}

export function AuditTarget({ event }: { event: AuditEvent }) {
  const path = auditTargetPath(event);
  const label = event.targetKey
    ? `${event.targetType ?? 'Target'} #${event.targetKey}`
    : 'Directory / aggregate';
  return path ? (
    <Link component={RouterLink} to={path}>
      {label}
    </Link>
  ) : (
    <>{label}</>
  );
}
