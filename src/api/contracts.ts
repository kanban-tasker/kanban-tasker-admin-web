import { z } from 'zod';

export const contextSchema = z.object({
  billingEnabled: z.boolean().optional(),
  announcementAudienceMode: z.enum(['managed', 'independent', 'allOnly']).optional(),
  displayName: z.string(),
  environment: z.string(),
});

export type AdminContext = z.infer<typeof contextSchema>;

export const userSchema = z.object({
  id: z.number(),
  displayName: z.string(),
  email: z.string(),
  createdAt: z.string(),
  lastSeenAt: z.string(),
  workspaceCount: z.number(),
  signupPlatform: z.string().nullish(),
  lastSignInPlatform: z.string().nullish(),
  lastActivePlatform: z.string().nullish(),
  stayedLocalAt: z.iso.datetime({ offset: true }).nullish(),
});

export const workspaceSchema = z.object({
  id: z.number(),
  name: z.string(),
  role: z.string(),
  joinedAt: z.string(),
  archived: z.boolean(),
});

export const billingSchema = z.object({
  state: z.enum(['available', 'disabled', 'unavailable']),
  planCode: z.string().nullable(),
  subscriptionStatus: z.string().nullable(),
  accessSource: z.string().nullable(),
  accessExpiresAt: z.string().nullable(),
});

export const announcementSchema = z.object({
  id: z.number(),
  title: z.string(),
  body: z.string(),
  severity: z.enum(['info', 'warning', 'critical']),
  placement: z.string(),
  audience: z.enum(['all', 'free', 'personal']),
  startsAt: z.string(),
  endsAt: z.string().nullable(),
  dismissible: z.boolean(),
  actionText: z.string().nullable(),
  actionUrl: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string().nullable(),
  archivedAt: z.string().nullable(),
});

export const feedbackSummarySchema = z.object({
  id: z.number(),
  userProfileId: z.number(),
  category: z.string(),
  message: z.string(),
  status: z.enum(['new', 'reviewed', 'closed']),
  displayName: z.string(),
  clientKind: z.string(),
  createdAt: z.string(),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal'),
  duplicateOfId: z.number().nullable().default(null),
});

export const attachmentSchema = z.object({
  id: z.number(),
  fileName: z.string(),
  uploadState: z.string(),
  retentionExpiresAt: z.string(),
  expiredAt: z.string().nullable(),
});

export const feedbackSchema = feedbackSummarySchema.extend({
  canContact: z.boolean(),
  contactEmail: z.string(),
  appVersion: z.string(),
  pageOrView: z.string(),
  osOrBrowser: z.string(),
  attachments: z.array(attachmentSchema),
});

export const downloadSchema = z.object({
  downloadUrl: z.url(),
  expiresAt: z.string(),
  fileName: z.string(),
});

export const pageSchema = <T extends z.ZodType>(item: T) =>
  z.object({ items: z.array(item), nextCursor: z.number().nullable() });

export const usersPageSchema = pageSchema(userSchema).extend({
  totalCount: z.number().int().nonnegative(),
});

export const usersSummarySchema = z.object({
  totalUsers: z.number().int().nonnegative(),
  active7Days: z.number().int().nonnegative(),
  active30Days: z.number().int().nonnegative(),
  establishedActive7Days: z.number().int().nonnegative(),
  establishedActive30Days: z.number().int().nonnegative(),
  platformCounts: z
    .array(
      z.object({
        platform: z.string(),
        signupCount: z.number().int().nonnegative(),
        lastSignInCount: z.number().int().nonnegative(),
        lastActiveCount: z.number().int().nonnegative().optional(),
      }),
    )
    .nullish(),
  calculatedAt: z.iso.datetime({ offset: true }),
});

export type UsersSummary = z.infer<typeof usersSummarySchema>;

export type Announcement = z.infer<typeof announcementSchema>;

export type Feedback = z.infer<typeof feedbackSchema>;

export type User = z.infer<typeof userSchema>;

export type AnnouncementInput = Pick<
  Announcement,
  | 'title'
  | 'body'
  | 'severity'
  | 'audience'
  | 'startsAt'
  | 'endsAt'
  | 'dismissible'
  | 'actionText'
  | 'actionUrl'
>;

export type ActivityFilter = '' | '7' | '30';
