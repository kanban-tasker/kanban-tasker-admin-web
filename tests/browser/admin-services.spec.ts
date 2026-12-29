import { expect, test } from '@playwright/test';

const now = '2026-09-18T12:00:00Z';
const start = '2026-09-17T12:00:00Z';
const feedback = {
  id: 1,
  userProfileId: 1,
  category: 'bug',
  message: 'Local fixture submission',
  status: 'new',
  displayName: 'Fixture account',
  clientKind: 'Web',
  createdAt: now,
  canContact: false,
  contactEmail: '',
  appVersion: 'fixture',
  pageOrView: 'Feedback',
  osOrBrowser: 'Chrome',
  attachments: [],
};
const initial = {
  feedbackId: 1,
  status: 'new',
  priority: 'normal',
  resolutionNote: null,
  duplicateOfId: null,
  duplicateTargetAvailable: true,
  duplicateCount: 2,
  githubIssueUrl: null,
  revision: 0,
  updatedAt: null,
  updatedBy: null,
};

test.beforeEach(async ({ page }) => {
  let triage: Record<string, unknown> = { ...initial };
  await page.route('http://localhost:5003/api/v1/admin/**', async (route) => {
    const path = new URL(route.request().url()).pathname.replace('/api/v1/admin/', '');
    let body: unknown = { items: [], nextCursor: null, totalCount: 0 };
    if (path === 'context') body = { displayName: 'Fixture operator', environment: 'Development' };
    if (path === 'overview')
      body = {
        totalUsers: 46,
        active7Days: 11,
        active30Days: 31,
        establishedActive7Days: 6,
        establishedActive30Days: 15,
        registered7Days: 8,
        registered30Days: 20,
        feedbackAwaitingReview: 3,
        activeAnnouncements: 1,
        scheduledAnnouncements: 2,
        calculatedAt: now,
      };
    if (path === 'operations/summary')
      body = {
        assessedAt: now,
        jobs: [
          { kind: 'reminders', total: 3, failed: 1, overdue: 1, expiredLeases: 1 },
          { kind: 'exports', total: 0, failed: 0, overdue: 0, expiredLeases: 0 },
          { kind: 'attachment-cleanup', total: 0, failed: 0, overdue: 0, expiredLeases: 0 },
        ],
        pushFailures: { count: 5, from: start, to: now },
      };
    if (path === 'system/status')
      body = {
        environment: 'Development',
        apiBuild: { version: 'fixture', revision: 'api-fixture-revision' },
        assessedAt: now,
        checks: [
          { key: 'api', kind: 'instance', state: 'available', code: null, checkedAt: now },
          { key: 'database', kind: 'connectivity', state: 'available', code: null, checkedAt: now },
          {
            key: 'billing',
            kind: 'connectivity',
            state: 'unavailable',
            code: 'service_auth_failed',
            checkedAt: now,
          },
          {
            key: 'attachment_storage',
            kind: 'connectivity',
            state: 'disabled',
            code: null,
            checkedAt: now,
          },
          {
            key: 'fcm_authority',
            kind: 'configuration',
            state: 'misconfigured',
            code: 'configuration_invalid',
            checkedAt: now,
          },
        ],
      };
    if (path === 'feedback')
      body = {
        items: [{ ...feedback, priority: triage.priority, duplicateOfId: triage.duplicateOfId }],
        nextCursor: null,
      };
    if (path === 'feedback/1') body = { ...feedback, status: triage.status };
    if (path === 'feedback/1/triage') {
      if (route.request().method() === 'PATCH') {
        const input = route.request().postDataJSON();
        triage = {
          ...triage,
          ...input,
          status: input.duplicateOfId ? 'closed' : input.status,
          revision: Number(triage.revision) + 1,
          updatedAt: now,
          updatedBy: 'fixture-operator',
        };
      }
      body = triage;
    }
    await route.fulfill({ json: body });
  });
});

for (const width of [1440, 768, 390]) {
  for (const mode of ['Light', 'Dark']) {
    test(`system and triage ${mode} at ${width}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.setViewportSize({ width, height: 1000 });
      await page.goto('/system');
      await page.getByRole('combobox', { name: 'Color theme' }).click();
      await page.getByRole('option', { name: mode, exact: true }).click();
      await expect(page.getByText('API instance', { exact: true })).toBeVisible();
      await expect(page.getByText('service auth failed')).toBeVisible();
      await expect(page.getByText('api-fixture-revision', { exact: false })).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
      await page.goto('/feedback/1?priority=urgent&status=new');
      await page.getByLabel('Resolution note').fill('Fixture resolution only');
      await page.getByLabel('Duplicate of submission ID').fill('2');
      await page.getByRole('button', { name: 'Save triage' }).click();
      await expect(page.getByText('Triage saved.')).toBeVisible();
      await expect(page.getByRole('combobox', { name: 'Status', exact: true })).toHaveText(
        'closed',
      );
      await page.reload();
      await expect(page.getByLabel('Resolution note')).toHaveValue('Fixture resolution only');
      await page.getByRole('link', { name: 'Back to feedback' }).click();
      await expect(page).toHaveURL(/priority=urgent&status=new/);
      await expect(page.getByText('Duplicate of #2')).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
      expect(errors).toEqual([]);
    });
  }
}

test('attention cards use the exact returned push window and remain independent', async ({
  page,
}) => {
  await page.goto('/overview');
  await page.getByRole('link', { name: /Push failures · 24 hours/ }).click();
  const url = new URL(page.url());
  expect(url.searchParams.get('from')).toBe(start);
  expect(url.searchParams.get('to')).toBe(now);
  expect(url.searchParams.get('attentionOnly')).toBe('true');
  await page.route('**/api/v1/admin/operations/summary', (route) =>
    route.fulfill({ status: 503, json: { error: 'Unavailable' } }),
  );
  await page.goto('/overview');
  await expect(page.getByRole('link', { name: 'All users 46' })).toBeVisible();
  await expect(page.getByText('The request could not be completed. Please retry.')).toBeVisible();
});

test('triage conflict and network failure preserve drafts without retrying saves', async ({
  page,
}) => {
  await page.goto('/feedback/1');
  let attempts = 0;
  await page.route('**/feedback/1/triage', async (route) => {
    if (route.request().method() !== 'PATCH') return route.fallback();
    attempts++;
    await route.fulfill({
      status: attempts === 1 ? 503 : 409,
      json: { error: 'This submission changed while you were editing.' },
    });
  });
  await page.getByLabel('Resolution note').fill('Keep my draft');
  await page.getByRole('button', { name: 'Save triage' }).click();
  await expect(page.getByText('The request could not be completed. Please retry.')).toBeVisible();
  await expect(page.getByLabel('Resolution note')).toHaveValue('Keep my draft');
  expect(attempts).toBe(1);
  await page.getByRole('button', { name: 'Save triage' }).click();
  await expect(page.getByText('This submission changed while you were editing.')).toBeVisible();
  await expect(page.getByLabel('Resolution note')).toHaveValue('Keep my draft');
  await expect(page.getByRole('button', { name: 'Save triage' })).toBeDisabled();
  expect(attempts).toBe(2);
  await page.getByRole('button', { name: 'Load current triage' }).click();
  await expect(page.getByLabel('Resolution note')).toHaveValue('');
});

test('new frontend revision offers reload and failed refresh hides previous health', async ({
  page,
}) => {
  await page.route('**/build-info.json', (route) =>
    route.fulfill({ json: { version: 'new', revision: 'a-new-served-revision' } }),
  );
  await page.goto('/system');
  await expect(page.getByRole('button', { name: 'Reload', exact: true })).toBeVisible();
  await expect(page.getByText('API instance', { exact: true })).toBeVisible();
  await page.route('**/api/v1/admin/system/status', (route) =>
    route.fulfill({ status: 503, json: { error: 'Unavailable' } }),
  );
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(page.getByText('API instance', { exact: true })).not.toBeVisible();
  await expect(page.getByRole('heading', { name: 'Loaded frontend' })).toBeVisible();
});
