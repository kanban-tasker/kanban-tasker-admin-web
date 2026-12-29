import { z } from 'zod';

export const buildInfoSchema = z.object({ version: z.string(), revision: z.string() });

export const systemCheckSchema = z.object({
  key: z.string(),
  kind: z.enum(['instance', 'connectivity', 'configuration']),
  state: z.enum(['available', 'unavailable', 'disabled', 'misconfigured']),
  code: z.string().nullable(),
  checkedAt: z.string(),
});

export const systemStatusSchema = z.object({
  environment: z.string(),
  apiBuild: buildInfoSchema,
  assessedAt: z.string(),
  checks: z.array(systemCheckSchema),
});

export const operationsSummarySchema = z.object({
  assessedAt: z.string(),
  jobs: z.array(
    z.object({
      kind: z.string(),
      failed: z.number().int().nonnegative(),
      overdue: z.number().int().nonnegative(),
      expiredLeases: z.number().int().nonnegative(),
      total: z.number().int().nonnegative(),
    }),
  ),
  pushFailures: z.object({
    count: z.number().int().nonnegative(),
    from: z.string(),
    to: z.string(),
  }),
});

const count = z.number().int().nonnegative();

export const deploymentActivitySchema = z.object({
  assessedAt: z.iso.datetime({ offset: true }),
  accountsSeen30Minutes: count,
  remindersNextHour: count,
  remindersNextTwoHours: count,
  processing: count,
  overdue: count,
  oldestOverdueSeconds: count.nullable(),
});

export type DeploymentActivity = z.infer<typeof deploymentActivitySchema>;

export const triageSchema = z.object({
  feedbackId: z.number(),
  status: z.enum(['new', 'reviewed', 'closed']),
  priority: z.enum(['low', 'normal', 'high', 'urgent']),
  resolutionNote: z.string().nullable(),
  duplicateOfId: z.number().nullable(),
  duplicateTargetAvailable: z.boolean(),
  duplicateCount: z.number(),
  githubIssueUrl: z.string().nullable(),
  revision: z.number(),
  updatedAt: z.string().nullable(),
  updatedBy: z.string().nullable(),
});

export type FeedbackTriage = z.infer<typeof triageSchema>;
export type SystemCheck = z.infer<typeof systemCheckSchema>;
export type OperationsSummary = z.infer<typeof operationsSummarySchema>;
