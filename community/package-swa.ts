import { copyFile, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { build } from 'vite';
import { z } from 'zod';
import { parseConfig } from '../src/config/parseConfig.ts';

const publicSettings = z.strictObject({
  environment: z.enum(['Staging', 'Production']),
  apiBaseUrl: z.url(),
  tenantId: z.uuid(),
  clientId: z.uuid(),
  apiScope: z.string().regex(/^api:\/\/[\w.-]+\/access_as_user$/),
});

export function staticSettings(input: unknown) {
  const settings = publicSettings.parse(input);
  // The browser validates the actual page origin again when it loads.
  return parseConfig(
    { ...settings, authMode: 'static-web-apps' },
    'https://admin.example.invalid',
    false,
  );
}

// Explicit rewrites keep the operator gate on deep links. SWA skips route
// rules for navigationFallback, so never use it for this site.
const operator = { allowedRoles: ['kanban_operator'] };
const sections = [
  'overview',
  'system',
  'audit',
  'operations',
  'feedback',
  'announcements',
  'users',
];
const routing = {
  routes: [
    { route: '/signed-out.html' },
    { route: '/auth-redirect.html' },
    { route: '/auth/redirect-bridge.js' },
    ...sections
      .flatMap((section) => ['/' + section, '/' + section + '/*'])
      .map((route) => ({ route, rewrite: '/index.html', ...operator })),
    { route: '/*', ...operator },
  ],
  responseOverrides: {
    '401': { statusCode: 302, redirect: '/.auth/login/aad?post_login_redirect_uri=.referrer' },
  },
  globalHeaders: {
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
  },
};

export async function packageSite(input: unknown, output: string) {
  const settings = staticSettings(input);
  await build({
    mode: 'static-web-apps',
    envDir: false,
    build: { outDir: output },
  });
  await build({
    configFile: false,
    publicDir: false,
    envDir: false,
    build: {
      outDir: resolve(output, 'auth'),
      lib: {
        entry: 'community/redirect.ts',
        formats: ['iife'],
        name: 'AdminRedirect',
        fileName: () => 'redirect-bridge.js',
      },
    },
  });
  await Promise.all([
    copyFile('auth-redirect.html', resolve(output, 'auth-redirect.html')),
    copyFile('community/signed-out.html', resolve(output, 'signed-out.html')),
    ...['LICENSE.txt', 'THIRD_PARTY_LICENSES.txt', 'THIRD_PARTY_NOTICES.md'].map((file) =>
      copyFile(file, resolve(output, file)),
    ),
    writeFile(
      resolve(output, 'env-config.js'),
      'window.__KANBAN_ADMIN_CONFIG__ = ' + JSON.stringify(settings) + ';\n',
    ),
    writeFile(resolve(output, 'staticwebapp.config.json'), JSON.stringify(routing, null, 2) + '\n'),
  ]);
}

if (import.meta.main) {
  const input: unknown = JSON.parse(await readFile('community/swa.local', 'utf8'));
  await packageSite(input, resolve('artifacts/static-web-apps'));
}
