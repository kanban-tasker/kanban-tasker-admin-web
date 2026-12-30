import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { chromium } from '@playwright/test';
import { packageSite, staticSettings } from './package-swa.ts';

const fixture = JSON.parse(await readFile('community/swa.example.json', 'utf8'));

test('only explicit hosted operator settings are accepted', () => {
  assert.deepEqual(staticSettings(fixture), { ...fixture, authMode: 'static-web-apps' });
  for (const invalid of [
    { apiBaseUrl: 'http://localhost:5003' },
    { apiBaseUrl: 'https://api.example.invalid/users' },
    { environment: 'Development' },
    { authMode: 'local-dev' },
    { clientSecret: 'forbidden' },
    { tenantId: '' },
    { clientId: 'missing' },
    { apiScope: 'api://example/other' },
  ]) {
    assert.throws(() => staticSettings({ ...fixture, ...invalid }));
  }
});

test('SWA package protects the app and serves standalone callback and logout pages', async (t) => {
  await mkdir('artifacts', { recursive: true });
  const output = await mkdtemp(resolve('artifacts/swa-test-'));
  t.after(() => rm(output, { recursive: true, force: true }));
  await packageSite(fixture, output);
  const read = (name: string) => readFile(resolve(output, name), 'utf8');
  const config = JSON.parse(await read('staticwebapp.config.json'));
  assert.equal(config.navigationFallback, undefined);
  assert.deepEqual(config.responseOverrides, {
    401: { statusCode: 302, redirect: '/.auth/login/aad?post_login_redirect_uri=.referrer' },
  });
  const exceptions = ['/signed-out.html', '/auth-redirect.html', '/auth/redirect-bridge.js'];
  assert.deepEqual(
    config.routes.slice(0, 3),
    exceptions.map((route) => ({ route })),
  );
  assert.deepEqual(config.routes.at(-1), { route: '/*', allowedRoles: ['kanban_operator'] });
  for (const entry of config.routes.slice(3)) {
    assert.deepEqual(entry.allowedRoles, ['kanban_operator']);
  }
  for (const section of [
    'overview',
    'system',
    'audit',
    'operations',
    'feedback',
    'announcements',
    'users',
  ]) {
    for (const route of ['/' + section, '/' + section + '/*']) {
      assert.ok(
        config.routes.some(
          (rule: { route: string; rewrite?: string }) =>
            rule.route === route && rule.rewrite === '/index.html',
        ),
      );
    }
  }
  assert.match(await read('index.html'), /\/admin-assets\//);
  assert.match(await read('index.html'), /href="\/kanban-tasker-logo\.png"/);
  assert.deepEqual(
    await readFile(resolve(output, 'kanban-tasker-logo.png')),
    await readFile('public/kanban-tasker-logo.png'),
  );
  assert.equal(
    await read('env-config.js'),
    'window.__KANBAN_ADMIN_CONFIG__ = ' + JSON.stringify(staticSettings(fixture)) + ';\n',
  );
  for (const file of ['LICENSE.txt', 'THIRD_PARTY_LICENSES.txt', 'THIRD_PARTY_NOTICES.md']) {
    assert.equal(await read(file), await readFile(file, 'utf8'));
  }
  assert.match(await read('THIRD_PARTY_NOTICES.md'), /Material Icons.*Apache License 2\.0/);
  assert.match(await read('THIRD_PARTY_LICENSES.txt'), /Apache License\s+Version 2\.0/);

  // Chromium executes the real compiled MSAL bridge with no provider or API.
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  const unexpected: string[] = [];
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== 'https://admin.example.invalid' || !exceptions.includes(url.pathname)) {
      unexpected.push(url.origin + url.pathname);
      return route.abort();
    }
    return route.fulfill({ path: resolve(output, url.pathname.slice(1)) });
  });
  await page.goto('https://admin.example.invalid/auth-redirect.html#invalid');
  await page
    .getByRole('status')
    .filter({ hasText: 'Could not complete sign-in' })
    .waitFor({ timeout: 5000 });
  assert.equal(new URL(page.url()).hash, '');
  await page.goto('https://admin.example.invalid/signed-out.html');
  assert.equal(await page.getByRole('status').innerText(), 'Signed out of Kanban Admin.');
  assert.equal(await page.getByRole('link').getAttribute('href'), '/');
  assert.deepEqual(unexpected, []);
});
