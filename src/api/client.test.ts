import { afterEach, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { request } from './client';

vi.mock('../auth/auth', () => ({
  authorization: async () => ({ authorization: 'Bearer fixture-token' }),
  rejectAuthorization: vi.fn(),
}));
vi.mock('../config/runtime', () => ({ config: { apiBaseUrl: 'https://api.example.test' } }));

afterEach(() => vi.unstubAllGlobals());

it.each(['feedback', 'announcements?status=active', 'feedback/123', 'announcements/123'])(
  'does not infer deletion from a missing resource at %s',
  async (path) => {
    const transport = vi.fn(async () => new Response(null, { status: 404 }));
    vi.stubGlobal('fetch', transport);

    await expect(request(path, z.unknown())).rejects.toMatchObject({
      status: 404,
      message: 'The requested resource could not be found. Refresh and try again.',
    });
    expect(transport).toHaveBeenCalledTimes(1);
  },
);
