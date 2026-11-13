import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAccessToken } from '../../../shared/api/base/access-token';
import { store } from '../../../shared/store';
import { sessionApi } from './session';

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

  it('returns the access token from a successful login', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ accessToken: 'token-1' }));

    const result = await store.dispatch(
      sessionApi.endpoints.login.initiate({
        email: 'ada@example.com',
        password: 'secret',
      }),
    );

    expect(result.data).toEqual({ accessToken: 'token-1' });
  });

  it('returns the response status when login is rejected', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: 'nope' }, 401));

    const result = await store.dispatch(
      sessionApi.endpoints.login.initiate({
        email: 'ada@example.com',
        password: 'secret',
      }),
    );

    expect(result.error).toEqual({ code: 401, data: undefined });
  });

  it('returns a zero code when login cannot reach the network', async () => {
    const cause = { message: 'offline' };
    fetchMock.mockRejectedValue(cause);

    const result = await store.dispatch(
      sessionApi.endpoints.login.initiate({
        email: 'ada@example.com',
        password: 'secret',
      }),
    );

    expect(result.error).toEqual({ code: 0, data: cause });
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

  it('returns the accepted message from a password reset request', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        { message: 'If an account exists, we sent a reset link.' },
        202,
      ),
    );

    const result = await store.dispatch(
      sessionApi.endpoints.forgotPassword.initiate({
        email: 'ada@example.com',
      }),
    );

    expect(result.data).toEqual({
      message: 'If an account exists, we sent a reset link.',
    });
  });

  it('returns the response status when a password reset request is rejected', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: 'slow down' }, 429));

    const result = await store.dispatch(
      sessionApi.endpoints.forgotPassword.initiate({
        email: 'ada@example.com',
      }),
    );

    expect(result.error).toEqual({ code: 429, data: undefined });
  });

  it('returns a zero code when a password reset request cannot reach the network', async () => {
    const cause = { message: 'offline' };
    fetchMock.mockRejectedValue(cause);

    const result = await store.dispatch(
      sessionApi.endpoints.forgotPassword.initiate({
        email: 'ada@example.com',
      }),
    );

    expect(result.error).toEqual({ code: 0, data: cause });
  });

  it('returns no body when the password is updated', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    const result = await store.dispatch(
      sessionApi.endpoints.resetPassword.initiate({
        token: 'reset-token',
        password: 'new-secret',
      }),
    );

    expect(result.data).toBeNull();
  });

  it('returns the response body when a password update is rejected', async () => {
    const body = { statusCode: 400, message: 'Choose a different password.' };
    fetchMock.mockResolvedValue(jsonResponse(body, 400));

    const result = await store.dispatch(
      sessionApi.endpoints.resetPassword.initiate({
        token: 'reset-token',
        password: 'new-secret',
      }),
    );

    expect(result.error).toEqual({ code: 400, data: body });
  });

  it('returns a zero code when a password update cannot reach the network', async () => {
    const cause = { message: 'offline' };
    fetchMock.mockRejectedValue(cause);

    const result = await store.dispatch(
      sessionApi.endpoints.resetPassword.initiate({
        token: 'reset-token',
        password: 'new-secret',
      }),
    );

    expect(result.error).toEqual({ code: 0, data: cause });
  });

  it('returns a zero code when the current user read cannot reach the network', async () => {
    const cause = { message: 'offline' };
    fetchMock.mockRejectedValue(cause);

    const request = store.dispatch(sessionApi.endpoints.currentUser.initiate());
    const result = await request;
    request.unsubscribe();

    expect(result.error).toEqual({ code: 0, data: cause });
  });

  it('posts logout and resolves without data', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    const result = await store.dispatch(sessionApi.endpoints.logout.initiate());

    expect(result.data).toBeNull();
    const request = fetchMock.mock.calls[0]?.[0];
    expect(request).toBeInstanceOf(Request);
    expect((request as Request).method).toBe('POST');
    expect(new URL((request as Request).url).pathname).toBe('/api/auth/logout');
  });

  it('returns the response status when logout fails', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: 'nope' }, 500));

    const result = await store.dispatch(sessionApi.endpoints.logout.initiate());

    expect(result.error).toEqual({ code: 500, data: undefined });
  });
});
