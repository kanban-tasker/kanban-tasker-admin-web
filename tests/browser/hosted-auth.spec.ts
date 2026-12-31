import { expect, test } from '@playwright/test';
import type { Announcement, AnnouncementInput } from '../../src/api/contracts';

const runtime = {
  authMode: 'app-service',
  environment: 'Development',
  apiBaseUrl: 'http://localhost:5003',
  tenantId: '11111111-1111-4111-8111-111111111111',
  clientId: '22222222-2222-4222-8222-222222222222',
  apiScope: 'api://development/access_as_user',
};
const identity = () => [
  {
    provider_name: 'aad',
    access_token: 'fixture-delegated-token',
    expires_on: new Date(Date.now() + 3600000).toISOString(),
    user_claims: [],
  },
];

test.beforeEach(async ({ page }) => {
  await page.route('**/env-config.js', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: 'window.__KANBAN_ADMIN_CONFIG__ = ' + JSON.stringify(runtime) + ';',
    }),
  );
  await page.route('**/.auth/me', (route) => route.fulfill({ json: identity() }));
  await page.route('http://localhost:5003/api/v1/admin/**', async (route) => {
    expect(route.request().headers().authorization).toBe('Bearer fixture-delegated-token');
    expect(route.request().headers()['x-kanban-dev-user']).toBeUndefined();
    await route.fulfill({
      json: route.request().url().endsWith('/context')
        ? { displayName: 'Fixture operator', environment: 'Development' }
        : { items: [], nextCursor: null },
    });
  });
});

test('API rejection removes protected content and does not replay a rejected token', async ({
  page,
}) => {
  await page.goto('/feedback');
  await expect(page.getByRole('heading', { name: 'Feedback', exact: true })).toBeVisible();
  let rejectedCalls = 0;
  await page.route(/\/api\/v1\/admin\/feedback(?:\?|$)/, async (route) => {
    rejectedCalls++;
    await route.fulfill({ status: 401, json: {} });
  });
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Sign in with Microsoft', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Feedback', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Retry connection' })).toHaveCount(0);
  await expect(
    page.getByText('The Kanban API rejected this Microsoft session. Sign in again.'),
  ).toBeVisible();
  expect(rejectedCalls).toBe(1);
});

test('a revoked operator loses access on the next read and remains denied after reload', async ({
  page,
}) => {
  await page.goto('/feedback');
  await expect(page.getByRole('heading', { name: 'Feedback', exact: true })).toBeVisible();
  await page.route('**/api/v1/admin/**', (route) => route.fulfill({ status: 403, json: {} }));
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('not authorized');
  await expect(page.getByRole('main')).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('not authorized');
  await expect(page.getByRole('main')).toHaveCount(0);
});

test('logout hides private data immediately and reports uncertain platform logout', async ({
  page,
}) => {
  await page.route('**/.auth/logout', (route) => route.fulfill({ status: 503 }));
  await page.goto('/feedback');
  await expect(page.getByRole('heading', { name: 'Feedback', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Retry sign out' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Feedback', exact: true })).toHaveCount(0);
  await page.route('**/.auth/logout', (route) => route.fulfill({ status: 204 }));
  await page.route('**/.auth/me', (route) => route.fulfill({ json: [] }));
  await page.getByRole('button', { name: 'Retry sign out' }).click();
  await expect(page.getByText('Signed out of Kanban Admin.', { exact: true })).toBeVisible();
});

test('hosted sessions without an expiry cannot load protected data', async ({ page }) => {
  let apiCalls = 0;
  await page.route('**/.auth/me', (route) =>
    route.fulfill({ json: [{ ...identity()[0], expires_on: null }] }),
  );
  await page.route('**/api/v1/admin/**', (route) => {
    apiCalls++;
    return route.fulfill({ status: 403 });
  });
  await page.goto('/users');
  await expect(page.getByText(/did not supply a Kanban API token/)).toBeVisible();
  await expect(page.getByRole('main')).toHaveCount(0);
  expect(apiCalls).toBe(0);
});

test('expired hosted sessions show a stable sign-in state without redirect loops', async ({
  page,
}) => {
  let reads = 0;
  await page.route('**/.auth/me', (route) => {
    reads++;
    return route.fulfill({ status: 401, json: [] });
  });
  await page.goto('/users/123');
  await expect(
    page.getByRole('button', { name: 'Sign in with Microsoft', exact: true }),
  ).toBeVisible();
  expect(reads).toBeLessThanOrEqual(2);
  await expect(page.getByRole('main')).toHaveCount(0);
});

test('signed-out visitors see the brand and sign-in action without an error or retry', async ({
  page,
}) => {
  await page.route('**/.auth/me', (route) => route.fulfill({ json: [] }));
  await page.goto('/feedback');
  await expect(page.getByRole('button', { name: 'Sign in with Microsoft' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Kanban Tasker' })).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Retry connection' })).toHaveCount(0);
  await expect(page.getByRole('main')).toHaveCount(0);
});

test('connection failures retain a useful retry action and recover', async ({ page }) => {
  await page.route('**/api/v1/admin/context', (route) => route.fulfill({ status: 503, json: {} }));
  await page.goto('/feedback');
  await expect(page.getByRole('alert')).toBeVisible();
  await page.route('**/api/v1/admin/context', (route) =>
    route.fulfill({ json: { displayName: 'Fixture operator', environment: 'Development' } }),
  );
  await page.getByRole('button', { name: 'Retry connection' }).click();
  await expect(page.getByRole('heading', { name: 'Feedback', exact: true })).toBeVisible();
});

test('forbidden accounts retain the access error without a connection retry', async ({ page }) => {
  await page.route('**/api/v1/admin/context', (route) => route.fulfill({ status: 403, json: {} }));
  await page.goto('/feedback');
  await expect(page.getByRole('alert')).toContainText('not authorized');
  await expect(page.getByRole('button', { name: 'Sign in with Microsoft' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Retry connection' })).toHaveCount(0);
  await expect(page.getByRole('main')).toHaveCount(0);
});

test('hosted sign-in removes the platform token fragment and preserves the route', async ({
  page,
}) => {
  await page.goto('/feedback?status=new#token=fixture-platform-payload');
  await expect(page.getByRole('heading', { name: 'Feedback', exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/feedback\?status=new$/);
});

for (const billingEnabled of [false, true]) {
  test(
    'operator can publish, edit and archive until revoked, Billing ' +
      (billingEnabled ? 'on' : 'off'),
    async ({ page }) => {
      let allowed = false;
      let record: Announcement | undefined;
      const writes: string[] = [];
      const denied: string[] = [];
      await page.route('http://localhost:5003/api/v1/admin/**', async (route) => {
        const request = route.request();
        expect(request.headers().authorization).toBe('Bearer fixture-delegated-token');
        expect(request.headers()['x-kanban-dev-user']).toBeUndefined();
        const path = new URL(request.url()).pathname.slice('/api/v1/admin/'.length);
        const action = request.method() + ' ' + path;
        if (!allowed) {
          denied.push(action);
          return route.fulfill({ status: 403, json: {} });
        }
        if (action === 'GET context') {
          return route.fulfill({
            json: {
              displayName: 'Fixture operator',
              environment: 'Development',
              billingEnabled,
              announcementAudienceMode: billingEnabled ? 'independent' : 'allOnly',
            },
          });
        }
        if (action === 'GET announcements') {
          return route.fulfill({ json: { items: record ? [record] : [], nextCursor: null } });
        }
        if (action === 'GET announcements/82' && record) return route.fulfill({ json: record });
        if (action === 'POST announcements' && !record) {
          record = {
            ...(request.postDataJSON() as AnnouncementInput),
            id: 82,
            placement: 'banner',
            createdAt: new Date().toISOString(),
            updatedAt: null,
            archivedAt: null,
          };
        } else if (action === 'PATCH announcements/82' && record && !record.archivedAt) {
          record = {
            ...record,
            ...(request.postDataJSON() as AnnouncementInput),
            updatedAt: new Date().toISOString(),
          };
        } else if (action === 'POST announcements/82/archive' && record && !record.archivedAt) {
          record.archivedAt = new Date().toISOString();
        } else {
          throw new Error('Unexpected fixture request ' + action);
        }
        writes.push(action);
        return route.fulfill({ json: record });
      });

      await page.goto('/announcements/new');
      await expect(page.getByRole('alert')).toContainText('not authorized');
      await expect(page.getByRole('main')).toHaveCount(0);
      expect(denied).toEqual(['GET context']);
      allowed = true;
      await page.reload();
      const title = page.getByRole('textbox', { name: 'Title', exact: true });
      const confirm = page
        .getByRole('dialog')
        .getByRole('button', { name: 'Confirm', exact: true });
      await title.fill('Garden maintenance');
      await page
        .getByRole('textbox', { name: 'Message', exact: true })
        .fill('The garden opens at noon.');
      const audience = page.getByRole('combobox', { name: /Audience/ });
      if (billingEnabled) {
        await audience.click();
        await page.getByRole('option', { name: 'Paid users' }).click();
      } else {
        await expect(audience).toBeDisabled();
        await expect(audience).toHaveText('Everyone');
      }
      await page.getByRole('button', { name: 'Publish announcement' }).click();
      await expect(confirm).toBeVisible();
      expect(writes).toEqual([]);
      await confirm.click();
      await page.getByRole('link', { name: 'Edit announcement Garden maintenance' }).click();
      await page.reload();
      await expect(title).toHaveValue('Garden maintenance');
      expect(record?.audience).toBe(billingEnabled ? 'personal' : 'all');
      await title.fill('Garden reopens');
      await page.getByRole('button', { name: 'Save changes' }).click();
      await confirm.click();
      await page.getByRole('link', { name: 'Edit announcement Garden reopens' }).click();
      await page.getByRole('button', { name: 'Archive', exact: true }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Archive', exact: true }).click();
      await page.getByRole('link', { name: 'View announcement Garden reopens' }).click();
      await expect(title).toBeDisabled();
      await expect(page.getByRole('button', { name: 'Archive', exact: true })).toHaveCount(0);
      expect(record?.audience).toBe(billingEnabled ? 'personal' : 'all');

      await page.getByRole('link', { name: 'Back to announcements' }).click();
      await page.getByRole('link', { name: 'New announcement' }).click();
      await title.fill('Another notice');
      await page.getByRole('textbox', { name: 'Message', exact: true }).fill('Fixture only.');
      await page.getByRole('button', { name: 'Publish announcement' }).click();
      await expect(confirm).toBeVisible();
      allowed = false;
      await confirm.click();
      await expect(page.getByRole('alert')).toContainText('not authorized');
      await expect(page.getByRole('main')).toHaveCount(0);
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await page.reload();
      await expect(page.getByRole('alert')).toContainText('not authorized');
      expect(denied.filter((request) => request.startsWith('POST'))).toEqual([
        'POST announcements',
      ]);
      expect(writes).toEqual([
        'POST announcements',
        'PATCH announcements/82',
        'POST announcements/82/archive',
      ]);
    },
  );
}

test('the visible admin tab notices revocation without navigating or making a write', async ({
  page,
}) => {
  await page.clock.install();
  let denied = false;
  let denials = 0;
  await page.route('**/api/v1/admin/context', (route) => {
    if (!denied) return route.fallback();
    denials++;
    return route.fulfill({ status: 403, json: {} });
  });
  await page.goto('/feedback');
  await expect(page.getByRole('heading', { name: 'Feedback', exact: true })).toBeVisible();
  denied = true;
  await page.clock.fastForward(61000);
  await expect(page.getByRole('alert')).toContainText('not authorized');
  await expect(page.getByRole('main')).toHaveCount(0);
  await page.clock.fastForward(61000);
  expect(denials).toBe(1);
});
