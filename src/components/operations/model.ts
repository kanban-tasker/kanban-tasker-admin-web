export const operationKinds = [
  'reminders',
  'push-deliveries',
  'exports',
  'attachment-cleanup',
] as const;
export type OperationKind = (typeof operationKinds)[number];
export const operationLabels: Record<OperationKind, string> = {
  reminders: 'Reminders',
  'push-deliveries': 'Push deliveries',
  exports: 'Workspace exports',
  'attachment-cleanup': 'Attachment cleanup',
};
export const operationStatuses: Record<OperationKind, string[]> = {
  reminders: [
    'scheduled',
    'processing',
    'delivered',
    'skipped',
    'unconfirmed',
    'suspended_workspace',
    'canceled',
    'failed',
    'expired',
  ],
  'push-deliveries': [
    'delivered',
    'skipped',
    'rejected',
    'permanent_failure',
    'transient_failure',
    'expired',
  ],
  exports: ['queued', 'processing', 'completed', 'failed', 'canceled', 'expired'],
  'attachment-cleanup': ['queued', 'processing', 'completed', 'failed'],
};
export function operationKind(value: string | undefined): OperationKind | null {
  return operationKinds.includes(value as OperationKind) ? (value as OperationKind) : null;
}

export function requiresHistory(kind: OperationKind, status: string) {
  if (kind === 'push-deliveries') return ['delivered', 'skipped'].includes(status);
  return (
    kind === 'reminders' &&
    ['delivered', 'skipped', 'unconfirmed', 'suspended_workspace', 'canceled', 'expired'].includes(
      status,
    )
  );
}
