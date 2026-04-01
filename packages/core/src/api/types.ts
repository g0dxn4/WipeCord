export interface RateLimitHeaders {
  limit: number | null;
  remaining: number | null;
  reset: number | null;
  resetAfter: number | null;
  bucket: string | null;
  retryAfter: number | null;
}

export interface ApiResponse<T> {
  ok: boolean;
  status: number;
  data: T | null;
  rateLimits: RateLimitHeaders;
}

export function parseRateLimitHeaders(headers: Headers): RateLimitHeaders {
  return {
    limit: parseFloat(headers.get('x-ratelimit-limit') ?? '') || null,
    remaining: parseFloat(headers.get('x-ratelimit-remaining') ?? '') || null,
    reset: parseFloat(headers.get('x-ratelimit-reset') ?? '') || null,
    resetAfter: parseFloat(headers.get('x-ratelimit-reset-after') ?? '') || null,
    bucket: headers.get('x-ratelimit-bucket'),
    retryAfter: parseFloat(headers.get('retry-after') ?? '') || null,
  };
}
