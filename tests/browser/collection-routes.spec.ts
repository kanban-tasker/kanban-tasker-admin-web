import { expect, test } from '@playwright/test';

for (const collection of ['feedback', 'announcements']) {
  test(`${collection} uses canonical collection reads with filters and pagination`, async ({
    page,
  }) => {
    const reads: URL[] = [];
    const unexpected: string[] = [];
    const item =
      collection === 'feedback'
        ? {
            id: 1,
            userProfileId: 1,
            category: 'bug',
            message: 'Fixture feedback',
            status: 'new',
            displayName: 'Fixture operator',
            clientKind: 'WinUI',
            createdAt: '2026-10-01T12:00:00Z',
          }
        : {
            id: 1,
            title: 'Fixture announcement',
            body: 'Fixture content',
            severity: 'info',
            placement: 'banner',
            audience: 'all',
            startsAt: '2026-10-01T12:00:00Z',
            endsAt: null,
            dismissible: true,
            actionText: null,
            actionUrl: null,
            createdAt: '2026-10-01T12:00:00Z',
            updatedAt: null,
            archivedAt: null,
          };
    await page.route('http://localhost:5003/api/v1/admin/**', async (route) => {
      const url = new URL(route.request().url());
      if (route.request().method() !== 'GET') unexpected.push(route.request().method());
      if (url.pathname === '/api/v1/admin/context')
        return route.fulfill({
          json: { displayName: 'Fixture operator', environment: 'Development' },
        });
      if (url.pathname !== `/api/v1/admin/${collection}`) {
        unexpected.push(url.pathname);
        return route.fulfill({ status: 404, json: {} });
      }
      reads.push(url);
      return route.fulfill({
        json: { items: [item], nextCursor: url.searchParams.has('cursor') ? null : 1 },
      });
    });

    const filters =
      collection === 'feedback'
        ? 'status=new&category=bug&userProfileId=1&priority=high&duplicates=duplicates&duplicateOfId=2'
        : 'status=active';
    await page.goto(`/${collection}?${filters}`);
    await expect(
      page.getByText(collection === 'feedback' ? 'Fixture feedback' : 'Fixture announcement', {
        exact: true,
      }),
    ).toBeVisible();
    for (const [key, value] of new URLSearchParams(filters)) {
      expect(reads[0]?.searchParams.get(key)).toBe(value);
    }
    await page.getByRole('button', { name: 'Next page', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Next page', exact: true })).toBeDisabled();
    expect(reads.at(-1)?.searchParams.get('cursor')).toBe('1');
    for (const [key, value] of new URLSearchParams(filters)) {
      expect(reads.at(-1)?.searchParams.get(key)).toBe(value);
    }
    await page.getByRole('button', { name: 'First page', exact: true }).click();
    await expect(page.getByRole('button', { name: 'First page', exact: true })).toBeDisabled();
    await page.getByRole('button', { name: 'Refresh', exact: true }).click();
    await expect.poll(() => reads.at(-1)?.searchParams.has('cursor')).toBe(false);

    await page.setViewportSize({ width: 390, height: 960 });
    const action = page.getByRole('link', {
      name: collection === 'feedback' ? /Review submission/ : /Edit announcement/,
    });
    await expect(action).toBeInViewport({ ratio: 1 });
    if (collection === 'feedback') {
      await page.getByRole('button', { name: 'Clear filters' }).click();
      await expect(page).toHaveURL(/\/feedback$/);
      await expect.poll(() => reads.at(-1)?.search).toBe('');
      await expect(page.getByRole('combobox', { name: 'Status' })).toHaveText('All statuses');
    } else {
      await page.getByRole('link', { name: 'New announcement' }).click();
      await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Planned maintenance');
      await page.getByRole('textbox', { name: 'Message', exact: true }).fill('A short update.');
      await page.getByRole('combobox', { name: 'Audience' }).click();
      await page.getByRole('option', { name: 'Free users' }).click();
      await page.getByRole('button', { name: 'Publish announcement' }).click();
      const dialog = page.getByRole('dialog', { name: 'Confirm publication' });
      await expect(dialog).toContainText('Planned maintenance');
      await expect(dialog).toContainText('Free users');
      await expect(dialog).toContainText('Development');
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await expect(page.getByRole('textbox', { name: 'Title', exact: true })).toHaveValue(
        'Planned maintenance',
      );
      await page.getByRole('link', { name: 'Back to announcements' }).click();
      await expect(page).toHaveURL(/\/announcements\?status=active$/);
    }
    expect(unexpected).toEqual([]);
  });

  test(`${collection} list 404 does not claim records were deleted`, async ({ page }) => {
    let recovered = false;
    await page.route('http://localhost:5003/api/v1/admin/**', (route) => {
      if (new URL(route.request().url()).pathname.endsWith('/context'))
        return route.fulfill({
          json: { displayName: 'Fixture operator', environment: 'Development' },
        });
      return recovered
        ? route.fulfill({ json: { items: [], nextCursor: null } })
        : route.fulfill({ status: 404, json: {} });
    });
    await page.goto(`/${collection}`);
    await expect(
      page.getByText('The requested resource could not be found. Refresh and try again.'),
    ).toBeVisible();
    await expect(page.getByText('This record no longer exists.')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Retry', exact: true })).toBeVisible();
    recovered = true;
    await page.getByRole('button', { name: 'Retry', exact: true }).click();
    await expect(page.getByText('0 results on this page')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Retry', exact: true })).toHaveCount(0);
  });
}
