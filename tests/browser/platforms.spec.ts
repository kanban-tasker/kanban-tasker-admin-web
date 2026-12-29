import { expect, test, type Page } from '@playwright/test';

const now = '2026-12-12T15:00:00Z';
const user = {
  id: 1,
  displayName: 'Sample user',
  email: 'sample@example.test',
  createdAt: '2026-09-28T01:00:00Z',
  lastSeenAt: now,
  workspaceCount: 0,
};
const identified = {
  ...user,
  signupPlatform: 'windows',
  lastSignInPlatform: 'android',
  lastActivePlatform: 'web',
  stayedLocalAt: '2026-09-28T01:00:45Z',
};
const other = {
  ...user,
  id: 2,
  displayName: 'Older account',
  email: 'older@example.test',
  signupPlatform: null,
  lastSignInPlatform: 'apple',
  lastActivePlatform: null,
  stayedLocalAt: null,
};
const connectionRequest = {
  ...user,
  id: 3,
  displayName: 'Requesting user',
  email: 'request@example.test',
  signupPlatform: 'mcp',
  lastSignInPlatform: 'mcp',
  lastActivePlatform: 'mcp',
};
const accounts = [identified, other, connectionRequest];
const summary = {
  totalUsers: accounts.length,
  active7Days: accounts.length,
  active30Days: accounts.length,
  establishedActive7Days: accounts.length,
  establishedActive30Days: accounts.length,
  calculatedAt: now,
};
const platformCounts = ['windows', 'ios', 'macos', 'apple', 'mcp', 'web', 'android', 'unknown'].map(
  (platform) => ({
    platform,
    signupCount: accounts.filter((row) => (row.signupPlatform ?? 'unknown') === platform).length,
    lastSignInCount: accounts.filter((row) => row.lastSignInPlatform === platform).length,
    lastActiveCount: accounts.filter((row) => (row.lastActivePlatform ?? 'unknown') === platform)
      .length,
  }),
);

async function fixture(page: Page, legacy = false, pageSize = accounts.length) {
  const reads: string[] = [];
  await page.route('http://localhost:5003/api/v1/admin/**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace('/api/v1/admin/', '');
    let body: unknown = { items: [], nextCursor: null };
    if (path === 'context') body = { displayName: 'Fixture operator', environment: 'Development' };
    if (path === 'users/summary') body = legacy ? summary : { ...summary, platformCounts };
    if (path === 'users') {
      reads.push(url.search);
      const signup = url.searchParams.get('signupPlatform');
      const last = url.searchParams.get('lastSignInPlatform');
      const active = url.searchParams.get('lastActivePlatform');
      const items = legacy
        ? [user]
        : accounts.filter(
            (record) =>
              (!signup || (record.signupPlatform ?? 'unknown') === signup) &&
              (!last || record.lastSignInPlatform === last) &&
              (!active || (record.lastActivePlatform ?? 'unknown') === active),
          );
      const cursor = Number(url.searchParams.get('cursor'));
      const rows = items.filter((row) => !cursor || row.id < cursor).sort((a, b) => b.id - a.id);
      body = {
        items: rows.slice(0, pageSize),
        totalCount: items.length,
        nextCursor: rows.length > pageSize ? rows[pageSize - 1].id : null,
      };
    }
    if (path === 'users/1') body = legacy ? user : identified;
    if (path === 'users/3') body = connectionRequest;
    if (path.endsWith('/identities')) body = [];
    if (path.endsWith('/usage'))
      body = { usedBytes: 0, reservedBytes: 0, activeBoards: 0, activeTasks: 0 };
    if (path.endsWith('/limits'))
      body = {
        state: 'unavailable',
        attachmentsEnabled: null,
        storageLimitBytes: null,
        maxBoards: null,
        maxTasks: null,
      };
    if (path.endsWith('/billing'))
      body = {
        state: 'disabled',
        planCode: null,
        subscriptionStatus: null,
        accessSource: null,
        accessExpiresAt: null,
      };
    await route.fulfill({ json: body, headers: { 'Access-Control-Allow-Origin': '*' } });
  });
  return reads;
}

for (const width of [390, 1440]) {
  test(
    'platform filters preserve search and activity through account navigation at ' + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 960 });
      const reads = await fixture(page);
      await page.goto('/users?search=sample&activeWithinDays=7&createdMoreThanDays=7&cursor=3');
      const panel = page.getByRole('button', { name: /^Platforms/ });
      if (width < 1200) await panel.click();
      const windows = page.getByRole('button', { name: 'Sign-up platform, Windows, 1' });
      const android = page.getByRole('button', { name: 'Last sign-in platform, Android, 1' });
      await windows.click();
      await android.click();
      const web = page.getByRole('button', { name: 'Last active platform, Web, 1' });
      await web.click();
      await expect(web).toHaveAttribute('aria-pressed', 'true');
      await expect
        .poll(() => reads.at(-1))
        .toBe(
          '?search=sample&activeWithinDays=7&createdMoreThanDays=7&signupPlatform=windows&lastSignInPlatform=android&lastActivePlatform=web',
        );
      await expect(windows).toHaveAttribute('aria-pressed', 'true');
      await expect(android).toHaveAttribute('aria-pressed', 'true');
      await expect(
        page.getByRole('button', { name: 'Sign-up platform, Unknown, 1' }),
      ).toBeVisible();
      await expect(page.getByText('Showing 1 of 1 matching users')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      const directory = page.url();
      await page.getByRole('link', { name: 'View account' }).click();
      await expect(page.getByRole('heading', { name: 'Account details' })).toBeVisible();
      await expect(page.getByText('Windows', { exact: true })).toBeVisible();
      await expect(page.getByText('Android', { exact: true })).toBeVisible();
      await expect(page.getByText('Last active platform', { exact: true })).toBeVisible();
      await expect(page.getByText('Web', { exact: true })).toBeVisible();
      await expect(page.getByText(/Current storage mode is unknown/)).toBeVisible();
      await page.getByRole('link', { name: 'Back to users' }).click();
      await expect(page).toHaveURL(directory);
      await expect(panel).toContainText('Windows');
      await expect(panel).toContainText('Android');
      await page.getByRole('button', { name: 'Reset filters' }).click();
      await expect(page).toHaveURL('/users');
      await expect(page.getByText('Apple (iOS or macOS)', { exact: true })).toBeVisible();
    },
  );
}

test('MCP sign-ins indicate requests while active MCP indicates delegated use', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await fixture(page);
  await page.goto('/users');
  await page.getByRole('button', { name: /^Platforms/ }).click();
  await expect(page.getByText(/delegated use for last active/)).toBeVisible();
  await page.getByRole('button', { name: 'Sign-up platform, MCP, 1' }).click();
  await page.getByRole('button', { name: 'Last sign-in platform, MCP, 1' }).click();
  await expect(page.getByText('Showing 1 of 1 matching users')).toBeVisible();
  const label = page.getByText('MCP (connection request)', { exact: true });
  await expect(label).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('link', { name: 'View account for Requesting user' }).click();
  await expect(page.getByRole('heading', { name: 'Account details' })).toBeVisible();
  await expect(label).toHaveCount(2);
  await expect(page.getByText('MCP (delegated activity)', { exact: true })).toBeVisible();
  await expect(page.getByText(/That request alone does not confirm approval/)).toBeVisible();
});

test('Unknown and legacy Apple remain distinct from explicit device claims', async ({ page }) => {
  await fixture(page);
  await page.goto('/users?signupPlatform=unknown&lastSignInPlatform=apple');
  await expect(page.getByText('Older account')).toBeVisible();
  const table = page.getByRole('table', { name: 'Users' });
  await expect(table.getByText('Unknown', { exact: true })).toHaveCount(2);
  await expect(table.getByText('Apple (iOS or macOS)', { exact: true })).toBeVisible();
  await expect(table.getByText(/Stay local/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Sign-up platform, Unknown, 1' }).click();
  await expect(page).toHaveURL('/users?lastSignInPlatform=apple');
  await page.getByRole('button', { name: 'Last sign-in platform, Apple, 1' }).click();
  await expect(page).toHaveURL('/users');
});

test('an older API cannot misrepresent the full list as platform-filtered results', async ({
  page,
}) => {
  await fixture(page, true);
  await page.goto('/users?signupPlatform=ios&activeWithinDays=7');
  await expect(page.getByText(/Platform reporting is unavailable/)).toBeVisible();
  await expect(page.getByText('Sample user')).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear platforms' }).click();
  await expect(page).toHaveURL('/users?activeWithinDays=7');
  await expect(page.getByText('Sample user')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Platforms/ })).toHaveCount(0);
  await page.getByRole('link', { name: 'View account' }).click();
  await expect(page.getByText('Unknown', { exact: true })).toHaveCount(2);
  await expect(page.getByText(/Stay local/)).toHaveCount(0);
});

test('a newer summary does not mask a list API that still ignores a platform filter', async ({
  page,
}) => {
  await fixture(page, true);
  await page.route('**/admin/users/summary', (route) =>
    route.fulfill({ json: { ...summary, platformCounts } }),
  );
  await page.goto('/users?lastSignInPlatform=unknown');
  await expect(page.getByRole('button', { name: /^Platforms/ })).toBeVisible();
  await expect(page.getByText(/Platform reporting is unavailable/)).toBeVisible();
  await expect(page.getByText('Sample user')).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear platforms' }).click();
  await expect(page.getByText('Sample user')).toBeVisible();
});

test('rapid platform picks retain both filters before the next render', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fixture(page);
  await page.goto('/users?activeWithinDays=7&cursor=3');
  const buttons = page.locator(
    'button[aria-label="Sign-up platform, Windows, 1"], button[aria-label="Last sign-in platform, Android, 1"]',
  );
  await expect(buttons).toHaveCount(2);
  const selectBoth = () =>
    buttons.evaluateAll((nodes) => nodes.forEach((node) => (node as HTMLButtonElement).click()));
  await selectBoth();
  await expect(page).toHaveURL(
    '/users?activeWithinDays=7&signupPlatform=windows&lastSignInPlatform=android',
  );
  await expect(page.getByText('Showing 1 of 1 matching users')).toBeVisible();
  await selectBoth();
  await expect(page).toHaveURL('/users?activeWithinDays=7');
});

for (const action of ['Next page', 'First page']) {
  test(`a stale ${action} click cannot override a new platform filter`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const reads = await fixture(page, false, 1);
    await page.goto('/users?activeWithinDays=7&cursor=3');
    const windows = page.getByRole('button', { name: 'Sign-up platform, Windows, 1' });
    const paging = page.getByRole('button', { name: action });
    await expect(windows).toBeVisible();
    await expect(paging).toBeEnabled();

    await windows.or(paging).evaluateAll(([filter, stalePage]) => {
      (filter as HTMLButtonElement).click();
      (stalePage as HTMLButtonElement).click();
    });

    await expect(page).toHaveURL('/users?activeWithinDays=7&signupPlatform=windows');
    await expect(page.getByText('Showing 1 of 1 matching users')).toBeVisible();
    expect(reads.at(-1)).toBe('?activeWithinDays=7&signupPlatform=windows');
  });
}

test('an empty cursor page cannot claim an unverified platform total', async ({ page }) => {
  await fixture(page);
  // The old list API counts all users before applying the cursor, ignoring platform filters.
  await page.route(
    (url) => url.pathname.endsWith('/admin/users') && url.searchParams.get('cursor') === '1',
    (route) =>
      route.fulfill({ json: { items: [], nextCursor: null, totalCount: accounts.length } }),
  );
  const filters = '?activeWithinDays=7&signupPlatform=windows&lastSignInPlatform=android';
  await page.goto('/users' + filters + '&cursor=1');
  await expect(page.getByRole('button', { name: /^Platforms/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'First page' })).toBeEnabled();
  await expect(page.getByText(/Showing .* matching users/)).toHaveCount(0);
  await expect(page.getByText('No accounts on this page.')).toBeVisible();
  await expect(
    page.getByText('The total for these platform filters could not be verified.'),
  ).toBeVisible();

  await page.getByRole('button', { name: 'First page' }).click();
  await expect(page).toHaveURL('/users' + filters);
  await expect(page.getByText('Showing 1 of 1 matching users')).toBeVisible();
  await expect(page.getByText('Sample user')).toBeVisible();
});

test('a platform with zero matches keeps its empty result', async ({ page }) => {
  await fixture(page);
  await page.goto('/users?signupPlatform=ios');
  await expect(page.getByText('No accounts found.')).toBeVisible();
  await expect(page.getByText('Showing 0 of 0 matching users')).toBeVisible();
});

test('a pre-activity API still shows sign-ins but cannot silently ignore a last active filter', async ({
  page,
}) => {
  await fixture(page);
  await page.route('**/admin/users/summary', (route) =>
    route.fulfill({
      json: {
        ...summary,
        platformCounts: [{ platform: 'web', signupCount: 0, lastSignInCount: 1 }],
      },
    }),
  );
  await page.route('**/admin/users?*', (route) =>
    route.fulfill({
      json: {
        items: [{ ...user, signupPlatform: null, lastSignInPlatform: 'web' }],
        totalCount: 1,
        nextCursor: null,
      },
    }),
  );
  await page.goto('/users?lastActivePlatform=android&activeWithinDays=7');
  await expect(page.getByText(/Platform reporting is unavailable/)).toBeVisible();
  await expect(page.getByText('Sample user')).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear platforms' }).click();
  await expect(page.getByText('Sample user')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Last sign-in platform, Web, 1' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Last active platform/ })).toHaveCount(0);
});
