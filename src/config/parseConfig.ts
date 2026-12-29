import { z } from 'zod';

const schema = z.object({
  authMode: z.enum(['local-dev', 'entra', 'app-service', 'static-web-apps']),
  apiBaseUrl: z.url(),
  environment: z.enum(['Development', 'Staging', 'Production']),
  tenantId: z.string().default(''),
  clientId: z.string().default(''),
  apiScope: z.string().default(''),
});
declare global {
  interface Window {
    __KANBAN_ADMIN_CONFIG__?: unknown;
  }
}

export function parseConfig(value: unknown, origin: string, development: boolean) {
  const config = schema.parse(value);
  const api = new URL(config.apiBaseUrl);
  const page = new URL(origin);
  const loopback = (url: URL) => ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (
    [api, page].some(
      (url) => url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback(url)),
    )
  )
    throw new Error('Administration requires HTTPS outside loopback.');
  if (
    config.authMode === 'local-dev' &&
    (!development || config.environment !== 'Development' || !loopback(page) || !loopback(api))
  )
    throw new Error(
      'Local development authentication is restricted to a local development server and API.',
    );
  if (
    config.authMode !== 'local-dev' &&
    (!z.uuid().safeParse(config.tenantId).success ||
      !z.uuid().safeParse(config.clientId).success ||
      !config.apiScope.startsWith('api://'))
  )
    throw new Error('Microsoft administrator authentication is not configured.');
  if (
    config.environment !== 'Development' &&
    (api.protocol !== 'https:' ||
      page.protocol !== 'https:' ||
      !['app-service', 'static-web-apps'].includes(config.authMode))
  )
    throw new Error('Hosted administration requires HTTPS and a supported platform sign-in.');
  if (
    config.authMode === 'static-web-apps' &&
    (api.protocol !== 'https:' || page.protocol !== 'https:')
  )
    throw new Error('Static Web Apps administration requires HTTPS.');

  if (
    !['http:', 'https:'].includes(api.protocol) ||
    api.pathname !== '/' ||
    api.username ||
    api.password ||
    api.search ||
    api.hash
  )
    throw new Error('Invalid API origin.');
  return Object.freeze({
    ...config,
    apiBaseUrl: config.apiBaseUrl.endsWith('/')
      ? config.apiBaseUrl.slice(0, -1)
      : config.apiBaseUrl,
  });
}
