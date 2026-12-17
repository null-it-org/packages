import { afterEach, beforeEach, vi } from 'vitest';

/**
 * Fake server: `/status/<code>` responds with that status, `/delay/<ms>` responds after that delay (unless aborted),
 * `/headers` echoes the request headers and every other path echoes the query parameters and JSON body.
 */
async function fakeFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = new URL(input instanceof Request ? input.url : input);

  const status = /\/status\/(\d+)$/.exec(url.pathname)?.[1];
  if (status) {
    return Response.json({ status }, { status: Number(status) });
  }

  const delay = /\/delay\/(\d+)$/.exec(url.pathname)?.[1];
  if (delay) {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => resolve(Response.json({ delay })), Number(delay));
      init?.signal?.addEventListener('abort', () => {
        clearTimeout(timeout);
        reject(new DOMException('The operation was aborted.', 'AbortError'));
      });
    });
  }

  if (url.pathname === '/headers') {
    return Response.json({ headers: Object.fromEntries(new Headers(init?.headers).entries()) });
  }

  const body = init?.body;
  return Promise.resolve(
    Response.json({
      args: Object.fromEntries(url.searchParams.entries()),
      json: typeof body === 'string' && body ? (JSON.parse(body) as unknown) : undefined,
      path: url.pathname,
    }),
  );
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(fakeFetch));
});

afterEach(() => {
  vi.unstubAllGlobals();
});
