import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { sessionApi } from '../../../shared/session/api';
import type { CurrentUser } from '../../../shared/session/types';
import {
  readAccessToken,
  setAccessToken,
} from '../../../shared/api/base/access-token';
import { store } from '../../../shared/store';
import { renderWithProviders } from '../../../test/render';
import { PrivateLayout } from './index';

const { fetchMock } = vi.hoisted(() => {
  const fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock };
});

const ada: CurrentUser = {
  id: 'user-1',
  email: 'ada@example.com',
  firstName: 'Ada',
  lastName: 'Lovelace',
};

function installMatchMedia(mobile: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: mobile && query.includes('max-width'),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

function pathOf(input: Parameters<typeof fetch>[0]): string {
  const url = input instanceof Request ? input.url : String(input);

  return new URL(url, window.location.origin).pathname;
}

// Logout answers with `logoutStatus`. Any later /me read is unauthorized,
// as it would be once the session is gone.
function answerFetch(logoutStatus: number) {
  fetchMock.mockImplementation(async (input) => {
    if (pathOf(input) === '/api/auth/logout') {
      return new Response(null, { status: logoutStatus });
    }

    return new Response(null, { status: 401 });
  });
}

function logoutCalls() {
  return fetchMock.mock.calls.filter(
    ([input]) => pathOf(input) === '/api/auth/logout',
  );
}

async function signIn(user: CurrentUser) {
  setAccessToken('access-token');
  await store.dispatch(
    sessionApi.util.upsertQueryData('currentUser', undefined, user),
  );
}

function renderLayout() {
  return renderWithProviders(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route element={<PrivateLayout />}>
          <Route element={<h1>nav-dashboard</h1>} path="/" />
          <Route element={<h1>nav-profile</h1>} path="/profile" />
        </Route>
        <Route element={<h1>login</h1>} path="/login" />
      </Routes>
    </MemoryRouter>,
  );
}

async function openMenu(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'user-menu-open' }));

  return screen.findByRole('menu');
}

describe('PrivateLayout header', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    answerFetch(204);
    store.dispatch(sessionApi.util.resetApiState());
    installMatchMedia(false);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('shows the full name and initials of the signed-in user', async () => {
    await signIn(ada);
    renderLayout();

    const trigger = screen.getByRole('button', { name: 'user-menu-open' });
    expect(within(trigger).getByText('Ada Lovelace')).toBeTruthy();
    expect(within(trigger).getByText('AL')).toBeTruthy();
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('falls back to the email when the user has no name', async () => {
    await signIn({ ...ada, firstName: '', lastName: '' });
    renderLayout();

    const trigger = screen.getByRole('button', { name: 'user-menu-open' });
    expect(within(trigger).getByText('ada@example.com')).toBeTruthy();
    expect(within(trigger).getByText('A')).toBeTruthy();
  });

  it('opens the menu and goes to the profile page', async () => {
    const user = userEvent.setup();
    await signIn(ada);
    renderLayout();

    const menu = await openMenu(user);

    // The open menu hides the page behind it from assistive tech.
    expect(
      screen
        .getByRole('button', { hidden: true, name: 'user-menu-open' })
        .getAttribute('aria-expanded'),
    ).toBe('true');
    expect(within(menu).getByText('ada@example.com')).toBeTruthy();

    await user.click(
      within(menu).getByRole('menuitem', { name: 'user-menu-profile' }),
    );

    expect(
      await screen.findByRole('heading', { name: 'nav-profile' }),
    ).toBeTruthy();
  });

  it('logs out, forgets the session and lands on login', async () => {
    const user = userEvent.setup();
    await signIn(ada);
    renderLayout();

    const menu = await openMenu(user);
    await user.click(
      within(menu).getByRole('menuitem', { name: 'user-menu-logout' }),
    );

    expect(await screen.findByRole('heading', { name: 'login' })).toBeTruthy();
    expect(logoutCalls()).toHaveLength(1);
    expect((logoutCalls()[0]?.[0] as Request).method).toBe('POST');
    expect(readAccessToken()).toBeUndefined();
    expect(
      sessionApi.endpoints.currentUser.select(undefined)(store.getState()).data,
    ).toBeUndefined();
    expect(screen.queryByText('logout-failed')).toBeNull();
  });

  it('still signs out locally when the logout request fails', async () => {
    const user = userEvent.setup();
    answerFetch(500);
    await signIn(ada);
    renderLayout();

    const menu = await openMenu(user);
    await user.click(
      within(menu).getByRole('menuitem', { name: 'user-menu-logout' }),
    );

    expect(await screen.findByRole('heading', { name: 'login' })).toBeTruthy();
    expect(await screen.findByText('logout-failed')).toBeTruthy();
    expect(readAccessToken()).toBeUndefined();
  });

  it('puts the account menu in the mobile bar', async () => {
    installMatchMedia(true);
    await signIn(ada);
    renderLayout();

    const bar = screen.getByRole('banner');
    expect(within(bar).getByRole('button', { name: 'nav-open' })).toBeTruthy();
    expect(
      within(bar).getByRole('button', { name: 'user-menu-open' }),
    ).toBeTruthy();
    expect(screen.getAllByRole('banner')).toHaveLength(1);
  });
});
