import { parseConfig } from './parseConfig';

export const config = parseConfig(
  window.__KANBAN_ADMIN_CONFIG__ ?? {
    authMode: import.meta.env.VITE_AUTH_MODE ?? 'entra',
    apiBaseUrl: import.meta.env.VITE_API_BASE_URL,
    environment: import.meta.env.VITE_ENVIRONMENT ?? 'Development',
    tenantId: import.meta.env.VITE_TENANT_ID ?? '',
    clientId: import.meta.env.VITE_CLIENT_ID ?? '',
    apiScope: import.meta.env.VITE_API_SCOPE ?? '',
  },
  window.location.origin,
  import.meta.env.DEV,
);
