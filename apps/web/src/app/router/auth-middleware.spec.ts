import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sessionApi } from '../../features/auth/api/session';
import { clearAccessToken } from '../../shared/api/base/access-token';
import { store } from '../../shared/store';
import { authMiddleware } from './auth-middleware';

const { fetchMock } = vi.hoisted(() => {
  const fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock };
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function locationOf(result: unknown): string | null {
  if (!(result instanceof Response)) return null;

  return result.headers.get('Location');
}

describe('authMiddleware', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    clearAccessToken();
    store.dispatch(sessionApi.util.resetApiState());
  });

  it('redirects to login when the current user request fails', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: 'nope' }, 500));
    const next = vi.fn();

    const result = await authMiddleware({} as never, next);

    expect(next).not.toHaveBeenCalled();
    expect(locationOf(result)).toBe('/login');
  });

  it('redirects to login when the response has no user', async () => {
    fetchMock.mockResolvedValue(jsonResponse(null));
    const next = vi.fn();

    const result = await authMiddleware({} as never, next);

    expect(next).not.toHaveBeenCalled();
    expect(locationOf(result)).toBe('/login');
  });

  it('continues when the current user is present', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ id: 'user-1', email: 'ada@example.com' }),
    );
    const next = vi.fn().mockResolvedValue('continued');

    const result = await authMiddleware({} as never, next);

    expect(next).toHaveBeenCalledOnce();
    expect(result).toBe('continued');
  });
});
