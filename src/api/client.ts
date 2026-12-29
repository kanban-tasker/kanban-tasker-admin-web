import { z } from 'zod';
import { authorization, rejectAuthorization } from '../auth/auth';
import { config } from '../config/runtime';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function request<T>(
  path: string,
  schema: z.ZodType<T>,
  options: {
    method?: string;
    body?: unknown;
    signal?: AbortSignal;
  } = {},
): Promise<T> {
  let headers: Record<string, string>;
  try {
    headers = await authorization();
  } catch (error) {
    if (path !== 'context') window.dispatchEvent(new CustomEvent('admin-access-lost'));
    throw error;
  }
  const response = await fetch(config.apiBaseUrl + '/api/v1/admin/' + path, {
    method: options.method ?? 'GET',
    headers: { ...headers, ...(options.body ? { 'Content-Type': 'application/json' } : {}) },
    body: options.body ? JSON.stringify(options.body) : undefined,
    credentials: 'omit',
    cache: 'no-store',
    signal: AbortSignal.any([
      AbortSignal.timeout(20000),
      ...(options.signal ? [options.signal] : []),
    ]),
  }).catch((error: unknown) => {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(
      0,
      error instanceof DOMException && error.name === 'TimeoutError'
        ? 'The Kanban API took too long to respond. Check the connection and try again.'
        : 'Cannot reach the Kanban API. Check the connection and try again.',
    );
  });
  if (!response.ok) {
    const messages: Record<number, string> = {
      401: 'Your session expired. Sign in again.',
      403: 'This account is not authorized to administer Kanban.',
      404: 'The requested resource could not be found. Refresh and try again.',
      429: 'Too many requests. Please wait before trying again.',
    };
    let message = messages[response.status] ?? 'The request could not be completed. Please retry.';
    if (response.status === 400 || response.status === 409) {
      const error: unknown = await response.json().catch(() => null);
      if (error && typeof error === 'object' && 'error' in error && typeof error.error === 'string')
        message = error.error;
    }
    if (response.status === 401) rejectAuthorization(headers);
    if (path !== 'context' && (response.status === 401 || response.status === 403))
      window.dispatchEvent(new CustomEvent('admin-access-lost'));
    throw new ApiError(response.status, message);
  }
  return schema.parse(await response.json());
}

export function queryString(values: Record<string, string | number | null | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values))
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  return params.size ? '?' + params.toString() : '';
}
