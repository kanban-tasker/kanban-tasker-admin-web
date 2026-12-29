import { expect, test } from '@playwright/test';

// Only the identity provider and API are fixtures. Boot the normal Entra client,
// including redirect recovery, account selection and the access recheck timer.
const runtime = {
  authMode: 'entra',
  environment: 'Development',
  apiBaseUrl: 'http://localhost:5003',
  tenantId: '11111111-1111-4111-8111-111111111111',
  clientId: '22222222-2222-4222-8222-222222222222',
  apiScope: 'api://independent/access_as_user',
};
const microsoftFixture = `
  export class PublicClientApplication {
    async initialize() {}
    async handleRedirectPromise() {
      if (!sessionStorage.getItem('expired')) {
        sessionStorage.setItem('expired', 'yes');
        throw new Error('invalid_grant');
      }
      return sessionStorage.getItem('signed-in') ? { account: { name: 'Fixture' } } : null;
    }
    setActiveAccount(account) { this.account = account; }
    getActiveAccount() { return this.account; }
    getAllAccounts() { return []; }
    async loginRedirect(options) {
      sessionStorage.setItem('signed-in', 'yes');
      location.assign(options.redirectStartPage);
    }
    async acquireTokenSilent({ scopes }) {
      if (scopes[0] !== 'api://independent/access_as_user') throw new Error('Wrong audience');
      return { accessToken: 'fixture-token' };
    }
  }
`;

for (const billingEnabled of [true, false]) {
  test(
    'independent redirect retry and role removal with Billing ' + (billingEnabled ? 'on' : 'off'),
    async ({ page }) => {
      await page.clock.install();
      let operator = false;
      let protectedReads = 0;
      await page.route('**/env-config.js', (route) =>
        route.fulfill({
          contentType: 'text/javascript',
          body: 'window.__KANBAN_ADMIN_CONFIG__ = ' + JSON.stringify(runtime) + ';',
        }),
      );
      await page.route('**/@azure_msal-browser.js*', (route) =>
        route.fulfill({ contentType: 'text/javascript', body: microsoftFixture }),
      );
      await page.route('http://localhost:5003/api/v1/admin/**', (route) => {
        expect(route.request().headers().authorization).toBe('Bearer fixture-token');
        expect(route.request().headers()['x-kanban-dev-user']).toBeUndefined();
        if (new URL(route.request().url()).pathname.endsWith('/context')) {
          return operator
            ? route.fulfill({
                json: { displayName: 'Fixture', environment: 'Development', billingEnabled },
              })
            : route.fulfill({ status: 403, json: {} });
        }
        protectedReads++;
        return route.fulfill({ json: { items: [], nextCursor: null } });
      });
      await page.goto('/feedback');
      const signIn = page.getByRole('button', { name: 'Sign in with Microsoft' });
      await signIn.click();
      const denied = page.getByRole('alert').filter({ hasText: 'not authorized' });
      await expect(denied).toBeVisible();
      expect(protectedReads).toBe(0);

      operator = true;
      await page.reload();
      await expect(page.getByRole('heading', { name: 'Feedback', exact: true })).toBeVisible();
      await expect.poll(() => protectedReads).toBeGreaterThan(0);
      operator = false;
      await page.clock.fastForward(61000);
      await expect(denied).toBeVisible();
      await expect(page.getByRole('main')).toHaveCount(0);
      await page.reload();
      await expect(denied).toBeVisible();
      await expect(page.getByRole('main')).toHaveCount(0);
    },
  );
}
