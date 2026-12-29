import { expect, test, type Page } from '@playwright/test';

const browserErrors = new WeakMap<Page, string[]>();
const user = {
  id: 1,
  displayName: 'Local Sample User',
  email: 'sample@example.test',
  createdAt: '2026-09-01T12:00:00Z',
  lastSeenAt: '2026-09-18T12:00:00Z',
  workspaceCount: 2,
};
const feedback = {
  id: 1,
  userProfileId: 1,
  category: 'bug',
  message: 'A sample feedback report for the admin interface.',
  status: 'new',
  displayName: user.displayName,
  clientKind: 'WinUI',
  createdAt: user.createdAt,
};
test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  browserErrors.set(page, errors);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.route('http://localhost:5003/api/v1/admin/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    const body = path.endsWith('/context')
      ? { displayName: 'Test admin', environment: 'Development' }
      : path.endsWith('/feedback')
        ? { items: [feedback], nextCursor: null }
        : path.endsWith('/users')
          ? { items: [user], nextCursor: null, totalCount: 1 }
          : path.endsWith('/users/summary')
            ? {
                totalUsers: 1,
                active7Days: 1,
                active30Days: 1,
                establishedActive7Days: 0,
                establishedActive30Days: 0,
                calculatedAt: '2026-09-18T12:00:00Z',
              }
            : path.endsWith('/users/1')
              ? user
              : path.endsWith('/billing')
                ? {
                    state: 'unavailable',
                    planCode: null,
                    subscriptionStatus: null,
                    accessSource: null,
                    accessExpiresAt: null,
                  }
                : { items: [], nextCursor: null };
    await route.fulfill({ json: body, headers: { 'Access-Control-Allow-Origin': '*' } });
  });
});
test.afterEach(async ({ page }) => {
  expect(browserErrors.get(page)).toEqual([]);
});

for (const width of [1440, 768, 390])
  for (const mode of ['Light', 'Dark'])
    test('navigation and ' + mode + ' theme at ' + width, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto('/feedback');
      await expect(page.getByRole('heading', { name: 'Feedback', exact: true })).toBeVisible();
      await page.getByRole('combobox', { name: 'Color theme' }).click();
      await page.getByRole('option', { name: mode, exact: true }).click();
      await expect(page.getByText(feedback.message)).toBeVisible();
      if (width < 900) await page.getByRole('button', { name: 'Open navigation' }).click();
      await page.getByRole('link', { name: 'Users', exact: true }).click();
      await expect(page.getByRole('heading', { name: 'Users', exact: true })).toBeVisible();
      await page.getByRole('link', { name: 'View account' }).click();
      await expect(
        page.getByText('Billing is unavailable. Plan and access could not be confirmed.'),
      ).toBeVisible();
      await page.reload();
      await expect(page.getByRole('heading', { name: user.displayName })).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBeTruthy();
    });
test('announcement validation keeps draft text', async ({ page }) => {
  await page.goto('/announcements/new');
  await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Maintenance notice');
  await page.getByRole('textbox', { name: 'Message', exact: true }).fill('A planned local test.');
  await page.getByRole('textbox', { name: 'Action text (optional)' }).fill('Read more');
  await page.getByRole('button', { name: 'Publish announcement' }).click();
  await expect(
    page.getByText('Provide both action text and an action URL, or leave both empty.'),
  ).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Title', exact: true })).toHaveValue(
    'Maintenance notice',
  );
});

test('saving and archiving update cached details before back navigation', async ({ page }) => {
  let item = {
    id: 81,
    title: 'Original title',
    body: 'Local fixture content.',
    severity: 'info',
    placement: 'banner',
    audience: 'all',
    startsAt: '2026-09-01T12:00:00Z',
    endsAt: null,
    dismissible: true,
    actionText: null,
    actionUrl: null,
    createdAt: '2026-09-01T12:00:00Z',
    updatedAt: null as string | null,
    archivedAt: null as string | null,
  };
  await page.route('http://localhost:5003/api/v1/admin/announcements**', async (route) => {
    const request = route.request();
    if (request.method() === 'PATCH') {
      item = { ...item, ...request.postDataJSON(), updatedAt: new Date().toISOString() };
    }
    if (request.url().endsWith('/archive')) item.archivedAt = new Date().toISOString();
    await route.fulfill({
      json:
        new URL(request.url()).pathname === '/api/v1/admin/announcements'
          ? { items: [item], nextCursor: null }
          : item,
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  });
  await page.goto('/announcements/81');
  await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Saved title');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(page).toHaveURL(/\/announcements$/);
  await expect(page.getByRole('row').filter({ hasText: 'Saved title' })).toBeVisible();
  await expect(page.getByText('1 results on this page')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('textbox', { name: 'Title', exact: true })).toHaveValue(
    'Saved title',
  );
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Archive', exact: true }).click();
  await expect(page).toHaveURL(/\/announcements$/);
  await expect(page.getByRole('row').filter({ hasText: 'Saved title' })).toContainText('Archived');
  await expect(page.getByText('1 results on this page')).toBeVisible();
  await page.goBack();
  await expect(
    page.getByText('This announcement is archived. Create a new announcement to publish again.'),
  ).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: 'Title', exact: true })).toBeDisabled();
});

for (const width of [1440, 768, 390]) {
  test(`user activity filters preserve search and history at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.route('http://localhost:5003/api/v1/admin/users?**', async (route) => {
      const params = new URL(route.request().url()).searchParams;
      const cursor = params.get('cursor');
      const search = params.get('search');
      const activity = params.get('activeWithinDays');
      await route.fulfill({
        json: {
          items: search === 'missing' ? [] : [{ ...user, id: cursor ? 2 : 1 }],
          nextCursor: cursor || search ? null : 1,
          totalCount: search === 'missing' ? 0 : search ? 1 : activity === '7' ? 28 : 40,
        },
      });
    });
    await page.route('http://localhost:5003/api/v1/admin/users/summary', async (route) => {
      await route.fulfill({
        json: {
          totalUsers: 50,
          active7Days: 28,
          active30Days: 40,
          establishedActive7Days: 6,
          establishedActive30Days: 20,
          calculatedAt: '2026-09-18T12:00:00Z',
        },
      });
    });
    await page.goto('/users?activeWithinDays=30');
    const weekly = page.getByRole('button', { name: 'Active in last 7 days' });
    const monthly = page.getByRole('button', { name: 'Active in last 30 days' });
    await expect(monthly).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Showing 1 of 40 matching users')).toBeVisible();
    await page.getByRole('button', { name: 'Next page' }).click();
    await expect(page).toHaveURL(/cursor=1/);
    await weekly.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/activeWithinDays=7$/);
    await expect(weekly).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Showing 1 of 28 matching users')).toBeVisible();
    await page.getByRole('textbox', { name: 'Search by email or user ID' }).fill('missing');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(page.getByText('Showing 0 of 0 matching users')).toBeVisible();
    await expect(weekly).toContainText('28');
    await expect(page.getByRole('button', { name: 'All users' })).toContainText('50');
    await page.reload();
    await expect(weekly).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('textbox', { name: 'Search by email or user ID' })).toHaveValue(
      'missing',
    );
    await page.goBack();
    await expect(page.getByText('Showing 1 of 28 matching users')).toBeVisible();
    await page.goForward();
    await expect(page.getByText('Showing 0 of 0 matching users')).toBeVisible();
    await monthly.click();
    await expect(page).toHaveURL(/activeWithinDays=30&search=missing$/);
    await expect(monthly).toHaveAttribute('aria-pressed', 'true');
    const established = page.getByRole('button', {
      name: 'Established accounts active in 30 days',
    });
    await established.click();
    await expect(page).toHaveURL(/createdMoreThanDays=30/);
    await expect(established).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText(/Background activity may contribute/)).toBeVisible();
    await page.getByRole('combobox', { name: 'Registered' }).click();
    await page.getByRole('option', { name: 'Last 7 days' }).click();
    await expect(page).toHaveURL(/createdWithinDays=7/);
    await expect(page).not.toHaveURL(/createdMoreThanDays/);
    await expect(monthly).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'All users' }).click();
    await expect(page).toHaveURL(/\/users\?search=missing$/);
    await expect(page.getByRole('combobox', { name: 'Registered' })).toContainText('Any time');
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBeTruthy();
  });
}

test('normalizes conflicting bookmarks before loading users and retains account age when switching activity', async ({
  page,
}) => {
  const reads: string[] = [];
  await page.route('http://localhost:5003/api/v1/admin/users?**', async (route) => {
    reads.push(new URL(route.request().url()).search);
    await route.fulfill({ json: { items: [user], nextCursor: null, totalCount: 1 } });
  });

  await page.goto(
    '/users?activeWithinDays=30&createdWithinDays=7&createdMoreThanDays=30&cursor=12',
  );
  await expect(page.getByText(user.displayName)).toBeVisible();
  await expect(page).toHaveURL(/users\?activeWithinDays=30&createdMoreThanDays=30$/);
  expect(reads).toEqual(['?activeWithinDays=30&createdMoreThanDays=30']);

  await page.getByRole('button', { name: 'Active in last 7 days' }).click();
  await expect(page.getByRole('combobox', { name: 'Registered' })).toContainText(
    'Over 30 days ago',
  );
  await expect.poll(() => reads.at(-1)).toBe('?activeWithinDays=7&createdMoreThanDays=30');
});

test('All users restores the full directory after selecting Established accounts', async ({
  page,
}) => {
  const establishedUser = { ...user, lastSeenAt: '2026-11-12T12:00:00Z' };
  const recent = {
    ...user,
    id: 2,
    displayName: 'New sample account',
    createdAt: '2026-11-22T12:00:00Z',
    lastSeenAt: '2026-11-22T12:00:00Z',
  };
  await page.route('**/admin/users/summary', (route) =>
    route.fulfill({
      json: {
        totalUsers: 2,
        active7Days: 1,
        active30Days: 2,
        establishedActive7Days: 1,
        establishedActive30Days: 1,
        calculatedAt: '2026-11-23T12:00:00Z',
      },
    }),
  );
  await page.route(/\/admin\/users(?:\?|$)/, async (route) => {
    const params = new URL(route.request().url()).searchParams;
    const filtered = params.has('activeWithinDays') || params.has('createdMoreThanDays');
    const items = filtered ? [establishedUser] : [establishedUser, recent];
    await route.fulfill({ json: { items, totalCount: items.length, nextCursor: null } });
  });

  await page.goto('/users');
  await page.getByRole('button', { name: 'Established accounts active in 30 days' }).click();
  await expect(page.getByText('Showing 1 of 1 matching users')).toBeVisible();
  await page.getByRole('button', { name: 'All users' }).click();
  await expect(page).toHaveURL(/\/users$/);
  await expect(page.getByRole('combobox', { name: 'Registered' })).toContainText('Any time');
  await expect(page.getByText('Showing 2 of 2 matching users')).toBeVisible();
  await expect(page.getByText(recent.displayName)).toBeVisible();
});

test('summary loading and failure leave the directory usable and refresh recovers both', async ({
  page,
}) => {
  let releaseSummary!: () => void;
  const pending = new Promise<void>((resolve) => {
    releaseSummary = resolve;
  });
  let unavailable = true;
  let summaryReads = 0;
  let userReads = 0;
  await page.route('http://localhost:5003/api/v1/admin/users', async (route) => {
    userReads++;
    await route.fulfill({ json: { items: [user], nextCursor: null, totalCount: 1 } });
  });
  await page.route('http://localhost:5003/api/v1/admin/users/summary', async (route) => {
    summaryReads++;
    await pending;
    // Invalid payload exercises the independent failure state without expected HTTP console noise.
    await route.fulfill({
      json: unavailable
        ? {}
        : {
            totalUsers: 1,
            active7Days: 1,
            active30Days: 1,
            establishedActive7Days: 0,
            establishedActive30Days: 0,
            calculatedAt: '2026-09-18T12:00:00Z',
          },
    });
  });
  await page.goto('/users');
  await expect(page.getByText(user.displayName)).toBeVisible();
  await expect(page.getByRole('button', { name: 'All users' })).toContainText('Loading');
  releaseSummary();
  await expect(
    page.getByText('Counts are unavailable. You can still filter and search users.'),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'All users' })).toContainText('Unavailable');
  await expect(page.getByText('Showing 1 of 1 matching users')).toBeVisible();
  unavailable = false;
  const previousSummaryReads = summaryReads;
  const previousUserReads = userReads;
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(page.getByRole('button', { name: 'All users' })).toHaveAccessibleName('All users 1');
  expect(summaryReads).toBeGreaterThan(previousSummaryReads);
  expect(userReads).toBeGreaterThan(previousUserReads);
});

test('account inspection keeps the directory search, filters and page separate from memberships', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/admin/users/1/workspaces**', async (route) => {
    const next = new URL(route.request().url()).searchParams.has('cursor');
    await route.fulfill({
      json: {
        items: [
          {
            id: next ? 12 : 11,
            name: next ? 'Next workspace' : 'First workspace',
            role: 'Owner',
            joinedAt: user.createdAt,
            archived: false,
          },
        ],
        nextCursor: next ? null : 11,
      },
    });
  });
  const directory = '/users?search=sample&activeWithinDays=7&createdMoreThanDays=7&cursor=2';
  await page.goto(directory);
  const account = page.getByRole('link', { name: 'View account for Local Sample User #1' });
  await expect(account).toBeVisible();
  await expect
    .poll(() => account.evaluate((link) => link.getBoundingClientRect().right))
    .toBeLessThanOrEqual(390);
  await account.click();
  await expect(page).toHaveURL(/\/users\/1$/);
  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page).toHaveURL(/\/users\/1\?cursor=11$/);
  await expect(page.getByText('Next workspace')).toBeVisible();
  await page.getByRole('link', { name: 'Back to users' }).click();
  await expect(page).toHaveURL(directory);
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(page).toHaveURL('/users?activeWithinDays=7&createdMoreThanDays=7');
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await expect(page).toHaveURL('/users');
  await expect(page.getByRole('combobox', { name: 'Registered' })).toContainText('Any time');
});

for (const billingEnabled of [false, true]) {
  test(
    'feedback and account details follow Billing enabled = ' + billingEnabled,
    async ({ page }) => {
      const billingRequests: string[] = [];
      page.on('request', (req) => {
        if (new URL(req.url()).pathname.endsWith('/billing')) billingRequests.push(req.method());
      });
      await page.route('http://localhost:5003/api/v1/admin/context', (route) =>
        route.fulfill({
          json: { displayName: 'Test admin', environment: 'Development', billingEnabled },
          headers: { 'Access-Control-Allow-Origin': '*' },
        }),
      );
      const accountFeedback = { ...feedback, category: 'billing_account' };
      await page.route('http://localhost:5003/api/v1/admin/feedback*', (route) =>
        route.fulfill({
          json: { items: [accountFeedback], nextCursor: null },
          headers: { 'Access-Control-Allow-Origin': '*' },
        }),
      );
      await page.route('http://localhost:5003/api/v1/admin/feedback/1', (route) =>
        route.fulfill({
          json: {
            ...accountFeedback,
            canContact: false,
            contactEmail: '',
            appVersion: '1',
            pageOrView: 'Boards',
            osOrBrowser: 'Test',
            attachments: [],
          },
          headers: { 'Access-Control-Allow-Origin': '*' },
        }),
      );
      const label = billingEnabled ? 'Billing account' : 'Account';
      await page.goto('/feedback');
      await page.getByRole('combobox', { name: /Category/ }).click();
      await page.getByRole('option', { name: label, exact: true }).click();
      await expect(page).toHaveURL(/category=billing_account/);
      const displayedCategory = billingEnabled ? /^billing account$/i : /^account$/i;
      await expect(page.getByRole('cell', { name: displayedCategory })).toBeVisible();
      await page.getByRole('link', { name: 'Review submission #1' }).click();
      await expect(page.getByRole('heading', { name: 'Submission #1' })).toBeVisible();
      await expect(page.getByText(displayedCategory)).toBeVisible();
      await page.goto('/users/1');
      await expect(page.getByRole('heading', { name: user.displayName })).toBeVisible();
      if (billingEnabled) {
        await expect(page.getByText(/Billing is unavailable/)).toBeVisible();
        expect(billingRequests).toContain('GET');
      } else {
        await expect(page.getByText(/Billing is unavailable|Plan and access/)).toHaveCount(0);
        expect(billingRequests).toEqual([]);
      }
    },
  );
}

test('a visible user page removes plan details when the administrator turns Billing off', async ({
  page,
}) => {
  await page.clock.install();
  let billingEnabled = true;
  let billingCalls = 0;
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.endsWith('/billing')) billingCalls++;
  });
  await page.route('**/api/v1/admin/context', (route) =>
    route.fulfill({
      json: { displayName: 'Test admin', environment: 'Development', billingEnabled },
      headers: { 'Access-Control-Allow-Origin': '*' },
    }),
  );
  await page.goto('/users/1');
  await expect(page.getByText(/Billing is unavailable/)).toBeVisible();
  const calls = billingCalls;
  billingEnabled = false;
  await page.clock.fastForward(61000);
  await expect(page.getByText(/Billing is unavailable|Plan and access/)).toHaveCount(0);
  await expect(page.getByRole('heading', { name: user.displayName })).toBeVisible();
  expect(billingCalls).toBe(calls);
});
