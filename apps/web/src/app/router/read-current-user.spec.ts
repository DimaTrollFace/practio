import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAccessToken } from '@/shared/api';
import { store } from '@/app/store';
import { sessionApi } from '@/entities/session';
import { readCurrentUser } from './read-current-user';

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

function requestedPath(call: Parameters<typeof fetch>): string {
  const [input] = call;
  return new URL(input instanceof Request ? input.url : String(input)).pathname;
}

const meCalls = () =>
  fetchMock.mock.calls.filter((call) => requestedPath(call) === '/api/auth/me')
    .length;

const user = {
  id: 'user-1',
  email: 'ada@example.com',
  firstName: 'Ada',
  lastName: 'Lovelace',
  role: 'nurse',
};

describe('readCurrentUser', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    clearAccessToken();
    store.dispatch(sessionApi.util.resetApiState());
  });

  it('reads the user from /me once and then from the cache', async () => {
    fetchMock.mockResolvedValue(jsonResponse(user));

    await expect(readCurrentUser()).resolves.toEqual(user);
    await expect(readCurrentUser()).resolves.toEqual(user);

    expect(meCalls()).toBe(1);
  });

  it('returns null for a guest and does not ask again', async () => {
    // /me is rejected, and so is the refresh the 401 triggers.
    fetchMock.mockImplementation(async () => jsonResponse(null, 401));

    await expect(readCurrentUser()).resolves.toBeNull();
    await expect(readCurrentUser()).resolves.toBeNull();

    expect(meCalls()).toBe(1);
    expect(
      fetchMock.mock.calls.filter(
        (call) => requestedPath(call) === '/api/auth/refresh',
      ),
    ).toHaveLength(1);
  });

  it('returns null when the network is unreachable', async () => {
    fetchMock.mockRejectedValue({ message: 'offline' });

    await expect(readCurrentUser()).resolves.toBeNull();
  });

  it('reads /me again after the API state is reset, as on logout', async () => {
    fetchMock.mockResolvedValue(jsonResponse(user));
    await readCurrentUser();

    store.dispatch(sessionApi.util.resetApiState());
    fetchMock.mockResolvedValue(jsonResponse(null, 401));

    await expect(readCurrentUser()).resolves.toBeNull();
    expect(meCalls()).toBe(2);
  });
});
