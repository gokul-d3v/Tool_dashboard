import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ApiClient } from '@/lib/api/client';
import { ApiAuthError, ApiValidationError } from '@/lib/api/errors';

describe('ApiClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validates successful responses with Zod and injects auth headers', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true, count: 42 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const client = new ApiClient({
      baseUrl: 'https://api.example.com',
      getAuthHeaders: async () => ({ Authorization: 'Bearer test-token' }),
    });

    const result = await client.request({
      path: '/health',
      schema: z.object({ ok: z.boolean(), count: z.number() }),
    });

    expect(result).toEqual({ ok: true, count: 42 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0];
    expect((init?.headers as Record<string, string>)['Authorization']).toBe('Bearer test-token');
  });

  it('throws ApiValidationError when response shape does not match schema', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ unexpected: 'shape' }), { status: 200 })
    );

    const client = new ApiClient({ baseUrl: 'https://api.example.com' });

    await expect(
      client.request({
        path: '/students',
        schema: z.object({ items: z.array(z.string()) }),
      })
    ).rejects.toBeInstanceOf(ApiValidationError);
  });

  it('throws ApiAuthError on 401 without retrying', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('Unauthorized', { status: 401 })
    );

    const client = new ApiClient({ baseUrl: 'https://api.example.com' });

    await expect(
      client.request({
        path: '/students',
        schema: z.object({}),
      })
    ).rejects.toBeInstanceOf(ApiAuthError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
