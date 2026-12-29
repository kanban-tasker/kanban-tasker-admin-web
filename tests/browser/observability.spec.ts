import { expect, test } from '@playwright/test';

const now = '2026-09-18T12:00:00Z';
const event = {
  id: 1,
  tenantId: 'fixture-tenant',
  actorObjectId: 'fixture-operator',
  action: 'users.view',
  outcome: 'succeeded',
  targetType: 'user',
  targetKey: '1',
  occurredAt: now,
  correlationId: 'fixture-correlation',
};
const operation = {
  id: '1',
  kind: 'reminders',
  status: 'failed',
  userProfileId: 1,
  workspaceId: 2,
  taskId: 3,
  attachmentId: null,
  reminderId: null,
  provider: null,
  attemptCount: 5,
  createdAt: now,
  updatedAt: now,
  scheduledAt: now,
  nextAttemptAt: now,
  lockedUntil: null,
  completedAt: null,
  canceledAt: null,
  expiresAt: null,
  errorCode: 'operation_failed',
  reason: null,
  attentionReason: 'failed',
  assessedAt: now,
};

test.beforeEach(async ({ page }) => {
  await page.route('http://localhost:5003/api/v1/admin/**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace('/api/v1/admin/', '');
    let body: unknown;
    if (path === 'context') body = { displayName: 'Fixture operator', environment: 'Development' };
    else if (path === 'overview')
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
    else if (path === 'users/summary')
      body = {
        totalUsers: 46,
        active7Days: 11,
        active30Days: 31,
        establishedActive7Days: 6,
        establishedActive30Days: 15,
        calculatedAt: now,
      };
    else if (path === 'users') body = { items: [], nextCursor: null, totalCount: 0 };
    else if (path === 'users/1')
      body = {
        id: 1,
        displayName: 'Fixture account',
        email: 'fixture@example.test',
        createdAt: now,
        lastSeenAt: now,
        workspaceCount: 0,
      };
    else if (path.endsWith('/identities'))
      body = [
        {
          provider: 'MicrosoftEntra',
          email: 'fixture@example.test',
          emailVerified: true,
          createdAt: now,
          lastUsedAt: now,
        },
      ];
    else if (path.endsWith('/usage'))
      body = { usedBytes: 1048576, reservedBytes: 0, activeBoards: 2, activeTasks: 30 };
    else if (path.endsWith('/limits'))
      body = {
        state: 'unavailable',
        attachmentsEnabled: null,
        storageLimitBytes: null,
        maxBoards: null,
        maxTasks: null,
      };
    else if (path.endsWith('/billing'))
      body = {
        state: 'disabled',
        planCode: null,
        subscriptionStatus: null,
        accessSource: null,
        accessExpiresAt: null,
      };
    else if (path === 'audit/1') body = event;
    else if (path === 'audit')
      body = {
        items: [event],
        nextCursor: url.searchParams.has('cursor') ? null : 'fixture-cursor',
        totalCount: 26,
      };
    else if (path.startsWith('operations/')) {
      const parts = path.split('/');
      const item = { ...operation, kind: parts[1] };
      body = parts.length === 3 ? item : { items: [item], nextCursor: null, totalCount: 1 };
    } else body = { items: [], nextCursor: null };
    await route.fulfill({ json: body, headers: { 'Access-Control-Allow-Origin': '*' } });
  });
});

for (const width of [1440, 768, 390]) {
  for (const theme of ['Light', 'Dark']) {
    test(`overview, audit, operations ${theme} at ${width}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.setViewportSize({ width, height: 1000 });
      await page.goto('/');
      await expect(page).toHaveURL(/overview$/);
      await page.getByRole('combobox', { name: 'Color theme' }).click();
      await page.getByRole('option', { name: theme, exact: true }).click();
      await page.getByRole('link', { name: /Established accounts active in 7 days 6/ }).click();
      await expect(page).toHaveURL(/users\?activeWithinDays=7&createdMoreThanDays=7$/);
      const registered = page.getByRole('combobox', { name: 'Registered' });
      await expect(registered).toContainText('Over 7 days ago');
      const weekly = page.getByRole('button', { name: /Established accounts active in 7 days/ });
      await expect(weekly).toHaveAttribute('aria-pressed', 'true');
      await page.getByRole('button', { name: 'All users' }).click();
      await expect(page).toHaveURL(/\/users$/);
      await expect(registered).toContainText('Any time');
      await registered.click();
      await page.getByRole('option', { name: 'Over 7 days ago' }).click();
      await expect(page).toHaveURL(/users\?createdMoreThanDays=7$/);
      await page.getByRole('button', { name: 'Active in last 7 days' }).click();
      await expect(weekly).toHaveAttribute('aria-pressed', 'true');
      await page.getByRole('button', { name: 'Active in last 7 days' }).click();
      await expect(page).toHaveURL(/users\?activeWithinDays=7$/);
      await page.goto('/overview');
      await page.getByRole('link', { name: 'Registered in 7 days 8' }).click();
      await expect(page.getByRole('combobox', { name: 'Registered' })).toContainText('Last 7 days');
      await page.reload();
      await expect(page).toHaveURL(/createdWithinDays=7/);
      await page.goto('/audit');
      await expect(page.getByText('users.view', { exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Next page' }).click();
      await expect(page).toHaveURL(/cursor=/);
      await page.goBack();
      await expect(page.getByRole('button', { name: 'First page' })).toBeDisabled();
      await page.getByRole('link', { name: 'Details', exact: true }).click();
      await expect(page.getByText('fixture-correlation')).toBeVisible();
      await page.getByRole('main').getByRole('link', { name: 'Audit history' }).click();
      await expect(page).toHaveURL(/range=custom/);
      await page.goto('/operations/reminders');
      await page.getByRole('button', { name: 'All records' }).click();
      await expect(page).toHaveURL(/attentionOnly=false/);
      await page.reload();
      await expect(page.getByRole('button', { name: 'All records' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await page.getByRole('link', { name: 'Details', exact: true }).click();
      await expect(page.getByText('operation_failed')).toBeVisible();
      await page.getByRole('link', { name: 'Back to operations' }).click();
      await expect(page).toHaveURL(/attentionOnly=false/);
      await page.getByRole('tab', { name: 'Workspace exports' }).click();
      await expect(page).toHaveURL(/exports\?attentionOnly=false/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      expect(errors).toEqual([]);
    });
  }
}

test('push history shows safe reasons and links attempts to the correct reminder', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 850 });
  const attempt = {
    ...operation,
    kind: 'push-deliveries',
    id: '17',
    reminderId: 1,
    provider: 'fcm',
    status: 'permanent_failure',
    attentionReason: 'historical_failure',
    errorCode: 'fcm_unregistered',
  };
  const attempts = [
    attempt,
    {
      ...attempt,
      id: '18',
      provider: 'web_push',
      reminderId: null,
      errorCode: 'subscription_gone',
    },
    { ...attempt, id: '19', errorCode: 'fcm_unregistered:private-fixture' },
  ];
  await page.route('**/api/v1/admin/operations/push-deliveries**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    const item = attempts.find(({ id }) => path.endsWith('/' + id));
    await route.fulfill({
      json: item ?? { items: attempts, totalCount: attempts.length, nextCursor: null },
    });
  });
  await page.goto('/operations/push-deliveries?userProfileId=1');
  const table = page.getByRole('table', { name: 'Operations' });
  await expect(table.getByText('Android registration no longer valid')).toBeVisible();
  await expect(table.getByText('Browser subscription no longer valid')).toBeVisible();
  await expect(table.getByText('Specific reason unavailable')).toBeVisible();
  await expect(table).not.toContainText('private-fixture');
  await expect(
    table
      .getByRole('row')
      .filter({ hasText: '#18' })
      .getByRole('link', { name: 'Reminder #1', exact: true }),
  ).toHaveCount(0);
  await table
    .getByRole('row')
    .filter({ hasText: '#17' })
    .getByRole('link', { name: 'Details' })
    .click();
  await expect(page.getByText('fcm_unregistered', { exact: true })).toBeVisible();
  await expect(page.getByText(/reopen the app/)).toBeVisible();
  await expect(page.getByText('Next attempt')).toHaveCount(0);
  await page.getByRole('link', { name: 'Reminder #1', exact: true }).click();
  await expect(page).toHaveURL(/operations\/reminders\/1$/);
  await page.getByRole('link', { name: 'All attempts for user #1' }).click();
  await expect(page).toHaveURL(/push-deliveries\?attentionOnly=false&userProfileId=1$/);
  await table
    .getByRole('row')
    .filter({ hasText: '#19' })
    .getByRole('link', { name: 'Details' })
    .click();
  await expect(page.getByText('operation_failed', { exact: true })).toBeVisible();
  await expect(page.getByRole('main')).not.toContainText('private-fixture');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('push skips without an endpoint explain why no provider was contacted in history and details', async ({
  page,
}) => {
  const reasons = ['preferences_disabled', 'no_active_endpoints'];
  const items = reasons.map((errorCode, index) => ({
    ...operation,
    id: String(index + 1),
    kind: 'push-deliveries',
    status: 'skipped',
    provider: 'unknown',
    errorCode,
    attentionReason: null,
  }));
  await page.route('**/api/v1/admin/operations/push-deliveries**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    const item = items.find(({ id }) => path.endsWith('/' + id));
    await route.fulfill({ json: item ?? { items, totalCount: items.length, nextCursor: null } });
  });
  await page.goto('/operations/push-deliveries?status=skipped&attentionOnly=false');
  const table = page.getByRole('table', { name: 'Operations' });
  await expect(table.getByText('No provider contacted')).toHaveCount(2);
  for (const reason of ['Push reminders turned off', 'No active devices']) {
    const row = table.getByRole('row').filter({ hasText: reason });
    await row.getByRole('link', { name: 'Details' }).click();
    await expect(page.getByRole('link', { name: 'Back to operations' })).toBeVisible();
    await expect(page.getByText('No provider contacted', { exact: true })).toBeVisible();
    await expect(page.getByRole('main')).not.toContainText('Unknown provider');
    await page.getByRole('link', { name: 'Back to operations' }).click();
  }
});

test('delivery filters keep the API values and incompatible statuses switch to all records', async ({
  page,
}) => {
  await page.route('**/api/v1/admin/operations/reminders**', async (route) => {
    const url = new URL(route.request().url());
    const status = url.searchParams.get('status') ?? 'delivered';
    const item = {
      ...operation,
      status,
      attentionReason: null,
      errorCode: status === 'skipped' ? 'no_active_endpoints' : null,
    };
    await route.fulfill({
      json: url.pathname.endsWith('/1') ? item : { items: [item], totalCount: 1, nextCursor: null },
    });
  });
  await page.goto('/operations/reminders');
  const select = page.getByRole('combobox', { name: 'Status' });
  for (const [label, status] of [
    ['Skipped', 'skipped'],
    ['Unconfirmed', 'unconfirmed'],
    ['Provider accepted', 'delivered'],
  ]) {
    await select.click();
    await page.getByRole('option', { name: label, exact: true }).click();
    await page.getByRole('button', { name: 'Apply filters' }).click();
    await expect(page).toHaveURL(new RegExp('status=' + status));
    await expect(page.getByRole('button', { name: 'All records' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByRole('table')).toContainText(label);
    if (status === 'skipped')
      await expect(page.getByRole('table')).toContainText('No active devices');
    if (status !== 'delivered') {
      await page.getByRole('button', { name: 'Needs attention' }).click();
      await expect(page).not.toHaveURL(/status=/);
      // Router navigation can update the URL before the keyed filter form remounts.
      await expect(select).toHaveText('All');
      await expect(page.getByRole('button', { name: 'Needs attention' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    }
  }
  await page.getByRole('link', { name: 'Details' }).click();
  await expect(page.getByText(/Device receipt is unknown/)).toBeVisible();
  await page.getByRole('link', { name: 'Back to operations' }).click();
  await expect(select).toHaveText('Provider accepted');
  await page.getByRole('tab', { name: 'Push deliveries' }).click();
  await page.getByRole('combobox', { name: 'Provider' }).click();
  await page.getByRole('option', { name: 'Android (FCM)' }).click();
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect(page).toHaveURL(/provider=fcm/);
});

test('diagnostics keep usage visible when limits fail', async ({ page }) => {
  await page.goto('/users/1');
  await expect(page.getByText('1 MiB', { exact: true })).toBeVisible();
  await expect(page.getByText('2 / Unavailable')).toBeVisible();
  await expect(page.getByText('Email verification: Verified')).toBeVisible();
  await page.route('**/users/1/limits', (route) =>
    route.fulfill({ status: 503, json: { message: 'Unavailable' } }),
  );
  await page.reload();
  await expect(page.getByText('1 MiB', { exact: true })).toBeVisible();
  await expect(
    page.getByText('Limits are unavailable. Local usage remains visible.'),
  ).toBeVisible();
});

test('filters submit through keyboard and clear restores full retained history', async ({
  page,
}) => {
  await page.goto('/audit');
  await page.getByRole('textbox', { name: 'Exact action' }).fill('users.view');
  await page.getByRole('textbox', { name: 'Exact action' }).press('Enter');
  await expect(page).toHaveURL(/action=users.view/);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page).not.toHaveURL(/from=/);
  await page.reload();
  await expect(page).not.toHaveURL(/from=/);
});

test('compact navigation stays accessible and survives reloads', async ({ page }) => {
  await page.goto('/overview');
  await page.getByRole('button', { name: 'Collapse navigation' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Expand navigation' })).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(nav.getByRole('link')).toHaveCount(7);
  await nav.getByRole('link', { name: 'Audit history' }).click();
  await expect(page.getByRole('heading', { name: 'Audit history' })).toBeVisible();
  await page.getByRole('button', { name: 'Expand navigation' }).click();
  await expect(nav.getByRole('link', { name: 'Overview' })).toBeVisible();
});

test('audit exact filters preserve trailing Z on apply', async ({ page }) => {
  await page.goto('/audit?range=custom&targetKey=ABCZ');
  await expect(page.getByRole('textbox', { name: 'Exact target ID' })).toHaveValue('ABCZ');
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect(page).toHaveURL(/targetKey=ABCZ/);
});

test('navigation works when browser preferences are blocked', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Storage blocked', 'SecurityError');
      },
    });
  });
  await page.goto('/overview');
  await page.getByRole('button', { name: 'Collapse navigation' }).click();
  await expect(page.getByRole('button', { name: 'Expand navigation' })).toBeVisible();
  await page.getByRole('link', { name: 'System status' }).click();
  await expect(page.getByRole('heading', { name: 'System status' })).toBeVisible();
});
