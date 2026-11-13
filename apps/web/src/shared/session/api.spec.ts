import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAccessToken } from '@/shared/api/base/access-token';
import { store } from '@/shared/store';
import { sessionApi } from './api';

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

describe('sessionApi', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    clearAccessToken();
    store.dispatch(sessionApi.util.resetApiState());
  });

  it('returns the current user from a successful session read', async () => {
    const user = { id: 'user-1', email: 'ada@example.com' };
    fetchMock.mockResolvedValue(jsonResponse(user));

    const request = store.dispatch(sessionApi.endpoints.currentUser.initiate());
    const result = await request;
    request.unsubscribe();

    expect(result.data).toEqual(user);
  });

  it('returns the response status when the current user read is rejected', async () => {
    fetchMock.mockResolvedValue(jsonResponse(null, 500));

    const request = store.dispatch(sessionApi.endpoints.currentUser.initiate());
    const result = await request;
    request.unsubscribe();

    expect(result.error).toEqual({ code: 500, data: null });
  });

  it('returns a zero code when the current user read cannot reach the network', async () => {
    const cause = { message: 'offline' };
    fetchMock.mockRejectedValue(cause);

    const request = store.dispatch(sessionApi.endpoints.currentUser.initiate());
    const result = await request;
    request.unsubscribe();

    expect(result.error).toEqual({ code: 0, data: cause });
  });
});
