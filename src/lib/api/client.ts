import { z } from 'zod';
import {
  ApiAuthError,
  ApiError,
  ApiRateLimitError,
  ApiTimeoutError,
  ApiValidationError,
} from './errors';

export interface ApiRequestOptions<T> {
  path: string;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  headers?: Record<string, string>;
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  schema: z.ZodType<T>;
  timeoutMs?: number;
  maxRetries?: number;
  cache?: RequestCache;
  next?: NextFetchRequestConfig;
}

const TRANSIENT_STATUS_CODES = new Set([429, 502, 503, 504]);

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryAfterMs(headerValue: string | null): number | null {
  if (!headerValue) return null;
  const seconds = Number(headerValue);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return seconds * 1000;
  }
  const dateMs = Date.parse(headerValue);
  if (!Number.isNaN(dateMs)) {
    return Math.max(0, dateMs - Date.now());
  }
  return null;
}

export function buildUrl(
  baseUrl: string,
  path: string,
  query?: Record<string, string | number | boolean | undefined | null>
): string {
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${normalizedBase}${normalizedPath}`);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

/**
 * Reusable server-side API client with timeout, transient retry, rate-limit backoff,
 * and strict Zod response validation.
 */
export class ApiClient {
  private readonly baseUrl: string;
  private readonly defaultTimeoutMs: number;
  private readonly getAuthHeaders?: () => Promise<Record<string, string>>;

  constructor(config: {
    baseUrl: string;
    timeoutMs?: number;
    getAuthHeaders?: () => Promise<Record<string, string>>;
  }) {
    this.baseUrl = config.baseUrl;
    this.defaultTimeoutMs = config.timeoutMs ?? 15000;
    this.getAuthHeaders = config.getAuthHeaders;
  }

  async request<T>(options: ApiRequestOptions<T>): Promise<T> {
    const url = buildUrl(this.baseUrl, options.path, options.query);
    const timeoutMs = options.timeoutMs ?? this.defaultTimeoutMs;
    const maxRetries = options.maxRetries ?? 2;

    let attempt = 0;

    while (true) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const authHeaders = this.getAuthHeaders ? await this.getAuthHeaders() : {};
        const headers: Record<string, string> = {
          Accept: 'application/json',
          ...authHeaders,
          ...options.headers,
        };

        let serializedBody: string | undefined;
        if (options.body !== undefined) {
          headers['Content-Type'] = headers['Content-Type'] ?? 'application/json';
          serializedBody = JSON.stringify(options.body);
        }

        const response = await fetch(url, {
          method: options.method ?? 'GET',
          headers,
          body: serializedBody,
          signal: controller.signal,
          cache: options.cache,
          next: options.next,
        });

        clearTimeout(timeoutId);

        if (response.status === 401 || response.status === 403) {
          throw new ApiAuthError(`Authentication/authorization failed (${response.status}) for ${options.path}`);
        }

        if (response.status === 429) {
          const retryAfterMs = parseRetryAfterMs(response.headers.get('Retry-After'));
          if (attempt < maxRetries) {
            attempt += 1;
            const backoffMs = retryAfterMs ?? Math.min(1000 * 2 ** attempt, 8000);
            await sleep(backoffMs);
            continue;
          }
          throw new ApiRateLimitError(retryAfterMs);
        }

        if (TRANSIENT_STATUS_CODES.has(response.status) && attempt < maxRetries) {
          attempt += 1;
          await sleep(Math.min(500 * 2 ** attempt, 4000));
          continue;
        }

        if (!response.ok) {
          const errorText = await response.text().catch(() => '');
          throw new ApiError(
            `API request failed (${response.status}) for ${options.path}`,
            response.status,
            'API_HTTP_ERROR',
            errorText
          );
        }

        const rawData: unknown = await response.json();
        const parsed = options.schema.safeParse(rawData);
        if (!parsed.success) {
          throw new ApiValidationError(
            `Response validation failed for ${options.path}`,
            parsed.error.issues
          );
        }

        return parsed.data;
      } catch (error) {
        clearTimeout(timeoutId);

        if (error instanceof DOMException && error.name === 'AbortError') {
          if (attempt < maxRetries) {
            attempt += 1;
            continue;
          }
          throw new ApiTimeoutError(timeoutMs, options.path);
        }

        if (error instanceof ApiError) {
          throw error;
        }

        if (attempt < maxRetries) {
          attempt += 1;
          await sleep(Math.min(500 * 2 ** attempt, 4000));
          continue;
        }

        throw new ApiError(
          error instanceof Error ? error.message : 'Unknown network error',
          500,
          'API_NETWORK_ERROR'
        );
      }
    }
  }
}
