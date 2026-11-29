import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearAccessToken,
  readAccessToken,
  setAccessToken,
} from './access-token';
import { subscribeToSessionExpired } from './session-expiry';
import { refreshAccessToken } from './refresh-access-token';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function installLocks(
  request?: (
    name: string,
    callback: () => Promise<boolean>,
  ) => Promise<boolean>,
): void {
  Object.defineProperty(navigator, 'locks', {
    configurable: true,
    value: request ? { request } : undefined,
  });
}

describe('refreshAccessToken', () => {
  let originalLocks: LockManager | undefined;

  beforeEach(() => {
    originalLocks = navigator.locks;
    clearAccessToken();
    installLocks();
  });

  afterEach(() => {
    Object.defineProperty(navigator, 'locks', {
      configurable: true,
      value: originalLocks,
    });
    vi.unstubAllGlobals();
    clearAccessToken();
  });

  it('stores the access token from a successful refresh', async () => {
    setAccessToken('expired-access-token');
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({ accessToken: 'refreshed-access-token' }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(refreshAccessToken()).resolves.toBe(true);

    expect(readAccessToken()).toBe('refreshed-access-token');
    const [url, init] = fetchMock.mock.calls[0];
    if (!(url instanceof URL)) {
      throw new Error('Expected refresh to be called with a URL');
    }
    expect(url.href).toBe(
      new URL('/api/auth/refresh', window.location.origin).href,
    );
    expect(init).toEqual({ method: 'POST', credentials: 'include' });
  });

  it('shares one refresh between callers that overlap', async () => {
    let resolveRefresh: (response: Response) => void = () => {
      throw new Error('refresh response was not ready');
    };
    const pending = new Promise<Response>((resolve) => {
      resolveRefresh = resolve;
    });
    const fetchMock = vi.fn<typeof fetch>(() => pending);
    vi.stubGlobal('fetch', fetchMock);

    const first = refreshAccessToken();
    const second = refreshAccessToken();

    expect(second).toBe(first);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    resolveRefresh(jsonResponse({ accessToken: 'refreshed-access-token' }));

    await expect(first).resolves.toBe(true);
    expect(readAccessToken()).toBe('refreshed-access-token');
  });

  it('clears the stored token when the refresh is rejected', async () => {
    setAccessToken('expired-access-token');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 401 })),
    );

    await expect(refreshAccessToken()).resolves.toBe(false);

    expect(readAccessToken()).toBeUndefined();
  });

  it.each([
    ['a success without a token', async () => jsonResponse({})],
    [
      'a network error',
      async (): Promise<Response> => {
        throw new TypeError('network down');
      },
    ],
  ])('clears the stored token on %s', async (_label, answer) => {
    setAccessToken('expired-access-token');
    vi.stubGlobal('fetch', vi.fn(answer));

    await expect(refreshAccessToken()).resolves.toBe(false);

    expect(readAccessToken()).toBeUndefined();
  });

  describe('expired session', () => {
    const listener = vi.fn();
    let unsubscribe: () => void = () => undefined;

    beforeEach(() => {
      listener.mockReset();
      unsubscribe = subscribeToSessionExpired(listener);
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => new Response(null, { status: 401 })),
      );
    });

    afterEach(() => {
      unsubscribe();
    });

    it('reports it when a signed-in tab cannot refresh', async () => {
      setAccessToken('expired-access-token');

      await refreshAccessToken();

      expect(listener).toHaveBeenCalledTimes(1);
    });

    // First load or after logout: there was no session to lose.
    it('does not report it for a guest', async () => {
      await refreshAccessToken();

      expect(listener).not.toHaveBeenCalled();
    });

    it('reports it once when the next refresh fails too', async () => {
      setAccessToken('expired-access-token');

      await refreshAccessToken();
      await refreshAccessToken();

      expect(listener).toHaveBeenCalledTimes(1);
    });
  });

  it('refreshes inside the shared tab lock', async () => {
    let isInsideLock = false;
    const request = vi.fn(
      async (name: string, callback: () => Promise<boolean>) => {
        isInsideLock = true;
        try {
          return await callback();
        } finally {
          isInsideLock = false;
        }
      },
    );
    installLocks(request);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        if (!isInsideLock) {
          throw new Error('refresh ran outside the tab lock');
        }
        return jsonResponse({ accessToken: 'refreshed-access-token' });
      }),
    );

    await expect(refreshAccessToken()).resolves.toBe(true);

    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0][0]).toBe('practio-refresh-access-token');
    expect(readAccessToken()).toBe('refreshed-access-token');
  });

  it('keeps the stored token and allows a later refresh when the tab lock is denied', async () => {
    setAccessToken('expired-access-token');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    installLocks(async () => {
      throw new Error('lock denied');
    });

    await expect(refreshAccessToken()).rejects.toThrow('lock denied');

    expect(readAccessToken()).toBe('expired-access-token');
    expect(fetchMock).not.toHaveBeenCalled();

    installLocks();
    vi.stubGlobal('fetch', async () =>
      jsonResponse({ accessToken: 'refreshed-access-token' }),
    );

    await expect(refreshAccessToken()).resolves.toBe(true);
    expect(readAccessToken()).toBe('refreshed-access-token');
  });
});
