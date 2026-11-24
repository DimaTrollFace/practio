import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearAccessToken,
  readAccessToken,
  setAccessToken,
} from '@/shared/api';
import { sessionApi } from '@/entities/session';
import { store } from '@/app/store';
import { useLogout } from './use-logout';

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

function StoreWrapper({ children }: { children: ReactNode }) {
  return <Provider store={store}>{children}</Provider>;
}

const user = { id: 'user-1', email: 'ada@example.com' };
const selectCurrentUser = sessionApi.endpoints.currentUser.select();

// A signed-in session: an access token and a cached current user.
async function signIn() {
  setAccessToken('access-token');
  fetchMock.mockResolvedValueOnce(jsonResponse(user));
  await store.dispatch(sessionApi.endpoints.currentUser.initiate());
  expect(selectCurrentUser(store.getState()).data).toEqual(user);
}

async function logOut() {
  const { result } = renderHook(() => useLogout(), { wrapper: StoreWrapper });
  let isLoggedOut: boolean | undefined;
  await act(async () => {
    isLoggedOut = await result.current.logout();
  });
  return isLoggedOut;
}

function expectSignedOut() {
  expect(readAccessToken()).toBeUndefined();
  expect(selectCurrentUser(store.getState()).data).toBeUndefined();
}

describe('useLogout', () => {
  beforeEach(async () => {
    fetchMock.mockReset();
    clearAccessToken();
    store.dispatch(sessionApi.util.resetApiState());
    await signIn();
  });

  it('signs out and reports success when the server ends the session', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

    await expect(logOut()).resolves.toBe(true);
    expectSignedOut();
  });

  it('signs out locally but reports failure when the server rejects', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({}, 500));

    await expect(logOut()).resolves.toBe(false);
    expectSignedOut();
  });

  it('signs out locally but reports failure when the network is down', async () => {
    fetchMock.mockRejectedValueOnce({ message: 'offline' });

    await expect(logOut()).resolves.toBe(false);
    expectSignedOut();
  });
});
