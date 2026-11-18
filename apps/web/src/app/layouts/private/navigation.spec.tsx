import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { renderWithProviders } from '@/test/render';
import { sessionApi, type CurrentUser } from '@/shared/session';
import { store } from '@/shared/store';
import { PrivateLayout } from './index';

const links = [
  ['nav-dashboard', '/'],
  ['nav-patients', '/patients'],
  ['nav-calendar', '/calendar'],
  ['nav-employees', '/employees'],
  ['nav-settings', '/settings'],
  ['nav-permissions', '/permissions'],
] as const;

const { fetchMock } = vi.hoisted(() => {
  const fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock };
});

async function signIn(role: CurrentUser['role']) {
  await store.dispatch(
    sessionApi.util.upsertQueryData('currentUser', undefined, {
      id: 'user-1',
      email: 'ada@example.com',
      firstName: 'Ada',
      lastName: 'Lovelace',
      role,
    }),
  );
}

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

function renderLayout(path = '/') {
  return renderWithProviders(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<PrivateLayout />}>
          {links.map(([label, routePath]) => (
            <Route
              key={routePath}
              element={<h1>{label}</h1>}
              path={routePath}
            />
          ))}
          <Route element={<h1>employee</h1>} path="/employees/:id/general" />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('PrivateLayout navigation', () => {
  beforeEach(async () => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }));
    store.dispatch(sessionApi.util.resetApiState());
    await signIn('admin');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.stubGlobal('fetch', fetchMock);
  });

  describe('desktop rail', () => {
    beforeEach(() => {
      installMatchMedia(false);
    });

    it('should link each item to its route', () => {
      renderLayout();
      const nav = screen.getByRole('navigation');

      for (const [label, routePath] of links) {
        expect(
          within(nav).getByRole('link', { name: label }).getAttribute('href'),
        ).toBe(routePath);
      }

      expect(
        within(nav)
          .getByRole('link', { name: 'nav-dashboard' })
          .getAttribute('aria-current'),
      ).toBe('page');
      expect(within(nav).getByText('nav-main')).toBeTruthy();
      expect(within(nav).getByText('nav-system')).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'nav-open' })).toBeNull();
    });

    it('should keep a section active on its inner pages', () => {
      renderLayout('/employees/42/general');
      const nav = screen.getByRole('navigation');

      expect(
        within(nav)
          .getByRole('link', { name: 'nav-employees' })
          .getAttribute('aria-current'),
      ).toBe('page');
      expect(
        within(nav)
          .getByRole('link', { name: 'nav-dashboard' })
          .hasAttribute('aria-current'),
      ).toBe(false);
    });

    it('should hide items the role may not open', async () => {
      await signIn('receptionist');
      renderLayout();
      const nav = screen.getByRole('navigation');

      expect(
        within(nav).getByRole('link', { name: 'nav-patients' }),
      ).toBeTruthy();
      expect(
        within(nav).queryByRole('link', { name: 'nav-settings' }),
      ).toBeNull();
      expect(
        within(nav).queryByRole('link', { name: 'nav-permissions' }),
      ).toBeNull();
      // Its only items are gone, so the System section is dropped too.
      expect(within(nav).queryByText('nav-system')).toBeNull();
    });

    it('should hide labels when the rail collapses and show them again', async () => {
      const user = userEvent.setup();
      renderLayout();
      const nav = screen.getByRole('navigation');

      await user.click(screen.getByRole('button', { name: 'nav-collapse' }));

      expect(nav.parentElement?.getAttribute('data-collapsed')).toBe('true');
      expect(
        within(nav).getByText('nav-main').getAttribute('aria-hidden'),
      ).toBe('true');
      expect(
        within(nav).getByText('nav-dashboard').getAttribute('aria-hidden'),
      ).toBe('true');
      expect(
        within(nav)
          .getByRole('link', { name: 'nav-dashboard' })
          .getAttribute('title'),
      ).toBe('nav-dashboard');

      await user.click(screen.getByRole('button', { name: 'nav-expand' }));

      expect(nav.parentElement?.hasAttribute('data-collapsed')).toBe(false);
      expect(
        within(nav).getByText('nav-dashboard').hasAttribute('aria-hidden'),
      ).toBe(false);
    });
  });

  describe('mobile drawer', () => {
    beforeEach(() => {
      installMatchMedia(true);
    });

    it('should open the drawer from the burger and close it after a link', async () => {
      const user = userEvent.setup();
      renderLayout();

      expect(screen.queryByRole('link', { name: 'nav-dashboard' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'nav-collapse' })).toBeNull();

      await user.click(screen.getByRole('button', { name: 'nav-open' }));

      const patients = await screen.findByRole('link', {
        name: 'nav-patients',
      });
      expect(patients.getAttribute('href')).toBe('/patients');

      await user.click(patients);

      expect(
        await screen.findByRole('heading', { name: 'nav-patients' }),
      ).toBeTruthy();
      await waitFor(() => {
        expect(screen.queryByRole('link', { name: 'nav-patients' })).toBeNull();
      });
    });
  });
});
