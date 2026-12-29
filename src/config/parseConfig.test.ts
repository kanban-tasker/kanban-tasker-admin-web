import { describe, expect, it, vi } from 'vitest';
import { parseConfig } from './parseConfig';

const local = {
  authMode: 'local-dev',
  apiBaseUrl: 'http://localhost:5003',
  environment: 'Development',
};
describe('admin configuration', () => {
  it('allows explicitly selected local development', () =>
    expect(parseConfig(local, 'http://localhost:5176', true).authMode).toBe('local-dev'));
  it('rejects local development in a built app', () =>
    expect(() => parseConfig(local, 'http://localhost:5176', false)).toThrow());
  it('rejects remote dev targets', () =>
    expect(() =>
      parseConfig(
        { ...local, apiBaseUrl: 'https://api.example.com' },
        'http://localhost:5176',
        true,
      ),
    ).toThrow());
  it('rejects remote pages with local auth', () =>
    expect(() => parseConfig(local, 'https://admin.example.com', true)).toThrow());
  it('fails closed when Microsoft configuration is absent', () =>
    expect(() =>
      parseConfig({ ...local, authMode: 'entra' }, 'http://localhost:5176', true),
    ).toThrow());
  it('requires platform auth for hosted environments', () =>
    expect(() =>
      parseConfig({ ...local, environment: 'Production' }, 'https://admin.example.com', false),
    ).toThrow());
});

const staticAdmin = {
  authMode: 'static-web-apps',
  apiBaseUrl: 'https://api.example.test',
  environment: 'Production',
  tenantId: '11111111-1111-4111-8111-111111111111',
  clientId: '22222222-2222-4222-8222-222222222222',
  apiScope: 'api://33333333-3333-4333-8333-333333333333/access_as_user',
};

const operator = { ...staticAdmin, authMode: 'entra', environment: 'Development' };

it('requires an explicit API origin even when a local operator has valid public identifiers', async () => {
  vi.resetModules();
  try {
    vi.stubGlobal('window', { location: { origin: 'http://localhost:5176' } });
    vi.stubEnv('VITE_AUTH_MODE', operator.authMode);
    vi.stubEnv('VITE_ENVIRONMENT', operator.environment);
    vi.stubEnv('VITE_TENANT_ID', operator.tenantId);
    vi.stubEnv('VITE_CLIENT_ID', operator.clientId);
    vi.stubEnv('VITE_API_SCOPE', operator.apiScope);
    vi.stubEnv('VITE_API_BASE_URL', undefined);
    await expect(import('./runtime')).rejects.toThrow(/apiBaseUrl/);
  } finally {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  }
});

it('allows explicit independent Entra sign-in on loopback and over HTTPS', () => {
  expect(parseConfig(operator, 'https://admin.example.test', false).authMode).toBe('entra');
  expect(
    parseConfig(
      { ...operator, apiBaseUrl: 'http://127.0.0.1:51470' },
      'http://localhost:5176',
      false,
    ).authMode,
  ).toBe('entra');
});

it.each([
  ['https://admin.example.test', 'http://api.example.test'],
  ['http://admin.example.test', 'https://api.example.test'],
  ['http://admin.example.test', 'http://api.example.test'],
])('rejects non-loopback HTTP for the operator at %s with API %s', (origin, apiBaseUrl) => {
  expect(() => parseConfig({ ...operator, apiBaseUrl }, origin, false)).toThrow('HTTPS');
});

it('allows hosted Static Web Apps with explicit Microsoft and HTTPS configuration', () =>
  expect(parseConfig(staticAdmin, 'https://admin.example.test', false).authMode).toBe(
    'static-web-apps',
  ));

it.each([
  { ...staticAdmin, clientId: '' },
  { ...staticAdmin, apiBaseUrl: 'http://api.example.test' },
  { ...staticAdmin, authMode: 'entra' },
])(
  'rejects missing Microsoft configuration, insecure origins, and unguarded hosted auth',
  (value) => expect(() => parseConfig(value, 'https://admin.example.test', false)).toThrow(),
);
