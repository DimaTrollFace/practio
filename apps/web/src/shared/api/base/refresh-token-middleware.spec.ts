import type { MiddlewareCallbackParams } from 'openapi-fetch';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAccessToken, setAccessToken } from './access-token';
import { refreshTokenMiddleware } from './refresh-token-middleware';

const { refreshAccessToken } = vi.hoisted(() => ({
  refreshAccessToken: vi.fn<() => Promise<boolean>>(),
}));

vi.mock('./refresh-access-token', () => ({
  refreshAccessToken,
}));

const { onRequest, onResponse, onError } = refreshTokenMiddleware;

if (!onRequest || !onResponse || !onError) {
  throw new Error('refresh token middleware is missing a hook');
}

const fetchMock = vi.fn<typeof fetch>();

function requestContext(
  request: Request,
  schemaPath: string,
  id: string,
): MiddlewareCallbackParams {
  return {
    request,
    schemaPath,
    id,
    params: {},
    options: {} as MiddlewareCallbackParams['options'],
  };
}

function apiRequest(path: string): Request {
  return new Request(new URL(path, window.location.origin));
}

function unauthorized(): Response {
  return new Response(null, { status: 401 });
}

function asRequest(input: RequestInfo | URL | undefined): Request {
  if (!(input instanceof Request)) {
    throw new Error('Expected the retry to be a Request');
  }

  return input;
}

describe('refreshTokenMiddleware', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    refreshAccessToken.mockReset();
    refreshAccessToken.mockResolvedValue(false);
    clearAccessToken();
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
  });

  it.each([
    '/api/auth/logout',
    '/api/auth/refresh',
    '/api/auth/forgot-password',
    '/api/auth/reset-password',
  ])('does not refresh a 401 from %s', async (schemaPath) => {
    const request = apiRequest(schemaPath);
    const response = unauthorized();

    expect(
      await onRequest(requestContext(request, schemaPath, schemaPath)),
    ).toBe(request);
    const result = await onResponse({
      ...requestContext(request, schemaPath, schemaPath),
      response,
    });

    expect(result).toBe(response);
    expect(refreshAccessToken).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('retries the captured request with the refreshed token', async () => {
    setAccessToken('expired-access-token');
    const request = apiRequest('/api/auth/me');
    request.headers.set('Authorization', 'Bearer expired-access-token');
    await onRequest(requestContext(request, '/api/auth/me', 'retry'));
    request.headers.set('X-After-Send', '1');

    refreshAccessToken.mockImplementation(async () => {
      setAccessToken('refreshed-access-token');
      return true;
    });
    const retryResponse = new Response(
      JSON.stringify({ id: 'user-1', email: 'ada@example.com' }),
      { status: 200 },
    );
    fetchMock.mockResolvedValue(retryResponse);

    const result = await onResponse({
      ...requestContext(request, '/api/auth/me', 'retry'),
      response: unauthorized(),
    });

    expect(result).toBe(retryResponse);
    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const retry = asRequest(fetchMock.mock.calls[0][0]);

    expect(retry).not.toBe(request);
    expect(retry.headers.get('Authorization')).toBe(
      'Bearer refreshed-access-token',
    );
    expect(retry.headers.has('X-After-Send')).toBe(false);
    expect(request.headers.get('X-After-Send')).toBe('1');
  });

  it('returns the unauthorized response when refresh fails', async () => {
    setAccessToken('expired-access-token');
    const request = apiRequest('/api/auth/me');
    const response = unauthorized();
    await onRequest(requestContext(request, '/api/auth/me', 'refresh-failed'));

    const result = await onResponse({
      ...requestContext(request, '/api/auth/me', 'refresh-failed'),
      response,
    });

    expect(result).toBe(response);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('retries only the request whose response was unauthorized', async () => {
    const me = apiRequest('/api/auth/me');
    const profile = apiRequest('/api/auth/me');
    me.headers.set('X-Request', 'me');
    profile.headers.set('X-Request', 'profile');
    await onRequest(requestContext(me, '/api/auth/me', 'me'));
    await onRequest(requestContext(profile, '/api/auth/me', 'profile'));
    refreshAccessToken.mockImplementation(async () => {
      setAccessToken('refreshed-access-token');
      return true;
    });
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }));

    await onResponse({
      ...requestContext(profile, '/api/auth/me', 'profile'),
      response: new Response(null, { status: 200 }),
    });
    await onResponse({
      ...requestContext(me, '/api/auth/me', 'me'),
      response: unauthorized(),
    });

    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
    const retry = asRequest(fetchMock.mock.calls[0][0]);

    expect(retry).not.toBe(profile);
    expect(retry.headers.get('X-Request')).toBe('me');
  });

  it('drops the captured request when the attempt fails', async () => {
    const request = apiRequest('/api/auth/me');
    await onRequest(requestContext(request, '/api/auth/me', 'failed'));
    await onError({
      ...requestContext(request, '/api/auth/me', 'failed'),
      error: new TypeError('network down'),
    });

    const response = unauthorized();
    const result = await onResponse({
      ...requestContext(request, '/api/auth/me', 'failed'),
      response,
    });

    expect(result).toBe(response);
    expect(refreshAccessToken).not.toHaveBeenCalled();
  });

  it('propagates a refresh failure after dropping the captured request', async () => {
    const request = apiRequest('/api/auth/me');
    const response = unauthorized();
    await onRequest(requestContext(request, '/api/auth/me', 'lock-denied'));
    refreshAccessToken.mockRejectedValue(new Error('lock denied'));

    await expect(
      onResponse({
        ...requestContext(request, '/api/auth/me', 'lock-denied'),
        response,
      }),
    ).rejects.toThrow('lock denied');

    refreshAccessToken.mockClear();
    const result = await onResponse({
      ...requestContext(request, '/api/auth/me', 'lock-denied'),
      response,
    });

    expect(result).toBe(response);
    expect(refreshAccessToken).not.toHaveBeenCalled();
  });
});
