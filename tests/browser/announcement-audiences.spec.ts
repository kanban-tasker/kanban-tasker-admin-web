import { expect, test, type Page } from '@playwright/test';
import type { AdminContext, Announcement } from '../../src/api/contracts';

async function fixture(
  page: Page,
  context: Partial<AdminContext>,
  audience: Announcement['audience'],
) {
  const writes: string[] = [];
  let record: Announcement = {
    id: 82,
    title: 'Maintenance',
    body: 'Scheduled downtime.',
    severity: 'info',
    placement: 'banner',
    audience,
    startsAt: '2026-09-01T12:00:00Z',
    endsAt: null,
    dismissible: true,
    actionText: null,
    actionUrl: null,
    createdAt: '2026-09-01T12:00:00Z',
    updatedAt: null,
    archivedAt: null,
  };
  await page.route('http://localhost:5003/api/v1/admin/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path.endsWith('/context')) {
      await route.fulfill({
        json: { displayName: 'Admin', environment: 'Development', ...context },
      });
      return;
    }
    if (['POST', 'PATCH'].includes(request.method())) {
      const input = request.postDataJSON();
      writes.push(input.audience);
      record = { ...record, ...input };
    }
    await route.fulfill({
      json:
        path.endsWith('/announcements') && request.method() === 'GET'
          ? { items: [record], nextCursor: null }
          : record,
    });
  });
  return writes;
}

test('an independent operator targets paid plans using the existing key', async ({ page }) => {
  const writes = await fixture(
    page,
    { billingEnabled: true, announcementAudienceMode: 'independent' },
    'all',
  );
  await page.goto('/announcements/new');
  await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Paid plan notice');
  await page.getByRole('textbox', { name: 'Message', exact: true }).fill('New feature.');
  await page.getByRole('combobox', { name: /Audience/ }).click();
  await expect(page.getByRole('option')).toHaveText(['Everyone', 'Free users', 'Paid users']);
  await page.getByRole('option', { name: 'Paid users' }).click();
  await expect(page.getByText('Paid users · Dismissible')).toBeVisible();
  await page.getByRole('button', { name: 'Publish announcement' }).click();
  await expect(page.getByRole('dialog')).toContainText('Paid users');
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(page.getByRole('cell', { name: 'Paid', exact: true })).toBeVisible();
  expect(writes).toEqual(['personal']);
});

test('older managed servers keep Personal in the list and editor', async ({ page }) => {
  await fixture(page, {}, 'personal');
  await page.goto('/announcements');
  await expect(page.getByRole('cell', { name: 'Personal', exact: true })).toBeVisible();
  await page.goto('/announcements/82');
  await expect(page.getByRole('combobox', { name: /Audience/ })).toHaveText('Personal users');
});

test('an operator can explicitly select Everyone with the keyboard while Billing is off', async ({
  page,
}) => {
  const writes = await fixture(page, { billingEnabled: false }, 'personal');
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/announcements/82');
  await page.addStyleTag({ content: 'html { font-size: 125% !important; }' });
  const select = page.getByRole('combobox', { name: /Audience/ });
  await expect(select).toHaveText('Paid users');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await select.press('Enter');
  await expect(page.getByRole('option', { name: 'Everyone' })).toBeVisible();
  await page.keyboard.press('Home');
  await page.keyboard.press('Enter');
  await expect(select).toHaveText('Everyone');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('dialog')).toContainText('Everyone');
  expect(writes).toEqual([]);
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(page).toHaveURL(/\/announcements$/);
  expect(writes).toEqual(['all']);
});

for (const saved of ['free', 'personal'] as const) {
  test('Billing off keeps a saved ' + saved + ' audience during edits', async ({ page }) => {
    const writes = await fixture(
      page,
      { billingEnabled: false, announcementAudienceMode: 'allOnly' },
      saved,
    );
    await page.goto('/announcements/new');
    const select = page.getByRole('combobox', { name: /Audience/ });
    await expect(select).toHaveText('Everyone');
    await expect(select).toBeDisabled();
    await page.goto('/announcements/82');
    const name = saved === 'personal' ? 'Paid' : 'Free';
    await expect(select).toHaveText(name + ' users');
    await expect(page.getByText(/Billing is off/)).toBeVisible();
    await select.click();
    await expect(page.getByRole('option')).toHaveText(['Everyone', name + ' users']);
    await page.keyboard.press('Escape');
    await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Updated notice');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByRole('dialog')).toContainText(name + ' users');
    await page.getByRole('button', { name: 'Confirm', exact: true }).click();
    await expect(page.getByRole('cell', { name: name + ' (saved)' })).toBeVisible();
    expect(writes).toEqual([saved]);
  });
}
