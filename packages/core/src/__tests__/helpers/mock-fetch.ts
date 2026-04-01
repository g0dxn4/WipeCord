import { vi } from 'vitest';

export interface MockResponse {
  status: number;
  body?: unknown;
  headers?: Record<string, string>;
}

const DEFAULT_RATE_HEADERS: Record<string, string> = {
  'x-ratelimit-limit': '5',
  'x-ratelimit-remaining': '4',
  'x-ratelimit-reset': String(Date.now() / 1000 + 10),
  'x-ratelimit-reset-after': '10',
  'x-ratelimit-bucket': 'test-bucket',
};

export function createMockResponse(mock: MockResponse): Response {
  const allHeaders = { ...DEFAULT_RATE_HEADERS, ...mock.headers };

  return {
    ok: mock.status >= 200 && mock.status < 300,
    status: mock.status,
    headers: new Headers(allHeaders),
    json: async () => mock.body,
    text: async () => JSON.stringify(mock.body),
  } as Response;
}

/**
 * Install a mock fetch that responds based on URL patterns.
 * Returns a handler registry to add routes.
 */
export function installMockFetch() {
  const routes: {
    pattern: string | RegExp;
    handler: (url: string, init?: RequestInit) => MockResponse;
  }[] = [];
  let fallback: MockResponse = { status: 404, body: { message: 'Not Found' } };

  const mockFetch = vi.fn(
    async (url: string | URL | Request, init?: RequestInit): Promise<Response> => {
      const urlStr = typeof url === 'string' ? url : url instanceof URL ? url.toString() : url.url;

      for (const route of routes) {
        const match =
          typeof route.pattern === 'string'
            ? urlStr.includes(route.pattern)
            : route.pattern.test(urlStr);
        if (match) {
          return createMockResponse(route.handler(urlStr, init));
        }
      }

      return createMockResponse(fallback);
    },
  );

  vi.stubGlobal('fetch', mockFetch);

  return {
    mockFetch,
    on(pattern: string | RegExp, handler: (url: string, init?: RequestInit) => MockResponse) {
      routes.push({ pattern, handler });
      return this;
    },
    onDelete(pattern: string | RegExp, handler: (url: string) => MockResponse) {
      routes.push({
        pattern,
        handler: (url, init) => {
          if (init?.method === 'DELETE') return handler(url);
          return fallback;
        },
      });
      return this;
    },
    setFallback(response: MockResponse) {
      fallback = response;
    },
    reset() {
      routes.length = 0;
      mockFetch.mockClear();
    },
  };
}
