import { z } from 'zod';

export const overviewSchema = z.object({
  totalUsers: z.number(),
  active7Days: z.number(),
  active30Days: z.number(),
  establishedActive7Days: z.number().int().nonnegative(),
  establishedActive30Days: z.number().int().nonnegative(),
  registered7Days: z.number(),
  registered30Days: z.number(),
  feedbackAwaitingReview: z.number(),
  activeAnnouncements: z.number(),
  scheduledAnnouncements: z.number(),
  calculatedAt: z.string(),
});

export const auditSchema = z.object({
  id: z.number(),
  tenantId: z.string(),
  actorObjectId: z.string(),
  action: z.string(),
  outcome: z.string(),
  targetType: z.string().nullable(),
  targetKey: z.string().nullable(),
  occurredAt: z.string(),
  correlationId: z.string(),
});

export const identitySchema = z.object({
  provider: z.string(),
  email: z.string().nullable(),
  emailVerified: z.boolean(),
  createdAt: z.string(),
  lastUsedAt: z.string(),
});

export const usageSchema = z.object({
  usedBytes: z.number(),
  reservedBytes: z.number(),
  activeBoards: z.number(),
  activeTasks: z.number(),
});

export const limitsSchema = z.object({
  state: z.enum(['available', 'disabled', 'unavailable']),
  attachmentsEnabled: z.boolean().nullable(),
  storageLimitBytes: z.number().nullable(),
  maxBoards: z.number().nullable(),
  maxTasks: z.number().nullable(),
});

export const operationSchema = z.object({
  id: z.string(),
  kind: z.string(),
  status: z.string(),
  userProfileId: z.number().nullable(),
  workspaceId: z.number().nullable(),
  taskId: z.number().nullable(),
  attachmentId: z.number().nullable(),
  reminderId: z.number().nullable(),
  provider: z.string().nullable(),
  attemptCount: z.number().nullable(),
  createdAt: z.string(),
  updatedAt: z.string().nullable(),
  scheduledAt: z.string().nullable(),
  nextAttemptAt: z.string().nullable(),
  lockedUntil: z.string().nullable(),
  completedAt: z.string().nullable(),
  canceledAt: z.string().nullable(),
  expiresAt: z.string().nullable(),
  errorCode: z.string().nullable(),
  reason: z.string().nullable(),
  attentionReason: z.string().nullable(),
  assessedAt: z.string(),
});

export function readPageSchema<T extends z.ZodType>(schema: T) {
  return z.object({
    items: z.array(schema),
    nextCursor: z.string().nullable(),
    totalCount: z.number(),
  });
}

export type AuditEvent = z.infer<typeof auditSchema>;
export type Operation = z.infer<typeof operationSchema>;
