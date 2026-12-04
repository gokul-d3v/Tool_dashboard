export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(message: string, status: number, code = 'API_ERROR', details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export class ApiTimeoutError extends ApiError {
  constructor(timeoutMs: number, url: string) {
    super(`API request timed out after ${timeoutMs}ms: ${url}`, 408, 'API_TIMEOUT');
    this.name = 'ApiTimeoutError';
  }
}

export class ApiAuthError extends ApiError {
  constructor(message = 'API authentication failed') {
    super(message, 401, 'API_AUTH_ERROR');
    this.name = 'ApiAuthError';
  }
}

export class ApiRateLimitError extends ApiError {
  public readonly retryAfterMs: number | null;

  constructor(retryAfterMs: number | null = null) {
    super('API rate limit exceeded', 429, 'API_RATE_LIMIT');
    this.name = 'ApiRateLimitError';
    this.retryAfterMs = retryAfterMs;
  }
}

export class ApiValidationError extends ApiError {
  constructor(message: string, details?: unknown) {
    super(message, 502, 'API_VALIDATION_ERROR', details);
    this.name = 'ApiValidationError';
  }
}
