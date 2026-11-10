import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearAccessToken,
  readAccessToken,
  setAccessToken,
} from './access-token';
import { fetchApi } from './fetch-api';

const { fetchMock } = vi.hoisted(() => {
  const fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock };
});

type OutgoingCall = {
  url: string;
  method: string;
  authorization: string | null;
  credentials: RequestCredentials | undefined;
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function outgoingCall(
  input: RequestInfo | URL,
  init?: RequestInit,
): OutgoingCall {
  if (input instanceof Request) {
    return {
      url: input.url,
      method: input.method,
      authorization: input.headers.get('Authorization'),
      credentials: input.credentials,
    };
  }

  const url = input instanceof URL ? input.href : input;
  return {
    url,
    method: init?.method ?? 'GET',
    authorization: new Headers(init?.headers).get('Authorization'),
    credentials: init?.credentials,
  };
}

function calls(): OutgoingCall[] {
  return fetchMock.mock.calls.map(([input, init]) => outgoingCall(input, init));
}

describe('fetchApi', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    clearAccessToken();
  });

  it('sends the stored access token and cookies on a protected request', async () => {
    setAccessToken('expired-access-token');
    fetchMock.mockResolvedValue(
      jsonResponse({ id: 'user-1', email: 'ada@example.com' }),
    );

    const result = await fetchApi.GET('/api/auth/me');

    expect(result.data).toEqual({ id: 'user-1', email: 'ada@example.com' });
    expect(calls()).toEqual([
      {
        url: new URL('/api/auth/me', window.location.origin).href,
        method: 'GET',
        authorization: 'Bearer expired-access-token',
        credentials: 'include',
      },
    ]);
  });

  it('omits the authorization header when no access token is stored', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ id: 'user-1', email: 'ada@example.com' }),
    );

    const result = await fetchApi.GET('/api/auth/me');

    expect(result.response.status).toBe(200);
    expect(calls()[0]?.authorization).toBeNull();
  });

  it('refreshes after a 401 and retries the protected request with the new token', async () => {
    setAccessToken('expired-access-token');
    fetchMock.mockImplementation(async (input) => {
      const request = outgoingCall(input);
      if (request.url.endsWith('/api/auth/refresh')) {
        return jsonResponse({ accessToken: 'refreshed-access-token' });
      }
      if (request.authorization === 'Bearer refreshed-access-token') {
        return jsonResponse({ id: 'user-1', email: 'ada@example.com' });
      }
      return new Response(null, { status: 401 });
    });

    const result = await fetchApi.GET('/api/auth/me');

    expect(result.data).toEqual({ id: 'user-1', email: 'ada@example.com' });
    expect(readAccessToken()).toBe('refreshed-access-token');
    expect(calls()).toEqual([
      {
        url: new URL('/api/auth/me', window.location.origin).href,
        method: 'GET',
        authorization: 'Bearer expired-access-token',
        credentials: 'include',
      },
      {
        url: new URL('/api/auth/refresh', window.location.origin).href,
        method: 'POST',
        authorization: null,
        credentials: 'include',
      },
      {
        url: new URL('/api/auth/me', window.location.origin).href,
        method: 'GET',
        authorization: 'Bearer refreshed-access-token',
        credentials: 'include',
      },
    ]);
  });

  it('returns the unauthorized response and drops the token when refresh fails', async () => {
    setAccessToken('expired-access-token');
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }));

    const result = await fetchApi.GET('/api/auth/me');

    expect(result.response.status).toBe(401);
    expect(result.data).toBeUndefined();
    expect(readAccessToken()).toBeUndefined();
    expect(calls().map((call) => call.url)).toEqual([
      new URL('/api/auth/me', window.location.origin).href,
      new URL('/api/auth/refresh', window.location.origin).href,
    ]);
  });

  it('returns the unauthorized response when the refresh request fails', async () => {
    setAccessToken('expired-access-token');
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockRejectedValueOnce(new TypeError('network down'));

    const result = await fetchApi.GET('/api/auth/me');

    expect(result.response.status).toBe(401);
    expect(readAccessToken()).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does not refresh a rejected login', async () => {
    setAccessToken('expired-access-token');
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }));

    const result = await fetchApi.POST('/api/auth/login', {
      body: {
        email: 'ada@example.com',
        password: 'correct-horse-battery',
      },
    });

    expect(result.response.status).toBe(401);
    expect(readAccessToken()).toBe('expired-access-token');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(calls()[0]).toMatchObject({
      url: new URL('/api/auth/login', window.location.origin).href,
      method: 'POST',
    });
  });
});
