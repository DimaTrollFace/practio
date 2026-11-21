import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { setScreen } from '@/test/media';
import { renderWithProviders } from '@/test/render';
import { sessionApi, type CurrentUser } from '@/shared/session';
import { store } from '@/shared/store';
import { PrivateLayout } from './private-layout';

const links = [
  ['nav-dashboard', '/'],
  ['nav-patients', '/patients'],
  ['nav-calendar', '/calendar'],
  ['nav-employees', '/employees'],
  ['nav-permissions', '/permissions'],
] as const;

// Nested under the Settings group, which opens and closes instead of linking.
const settingsLinks = [
  ['nav-clinic-settings', '/settings/clinic'],
  ['nav-genders', '/settings/genders'],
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

function renderLayout(path = '/') {
  return renderWithProviders(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<PrivateLayout />}>
          {[...links, ...settingsLinks].map(([label, routePath]) => (
            <Route
              key={routePath}
              element={<h1 data-testid={`page-${label}`} />}
              path={routePath}
            />
          ))}
          <Route element={<h1>employee</h1>} path="/employees/:id/general" />
          <Route element={<h1>clinic</h1>} path="/settings/clinic/general" />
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
      setScreen('desktop');
    });

    it('should link each item to its route', () => {
      renderLayout();
      const nav = screen.getByRole('navigation');

      for (const [label, routePath] of links) {
        expect(within(nav).getByTestId(label).getAttribute('href')).toBe(
          routePath,
        );
      }

      expect(
        within(nav).getByTestId('nav-dashboard').getAttribute('aria-current'),
      ).toBe('page');
      expect(within(nav).getByText('nav-main')).toBeTruthy();
      expect(within(nav).getByText('nav-system')).toBeTruthy();
      expect(screen.queryByTestId('nav-open')).toBeNull();
    });

    it('should keep a section active on its inner pages', () => {
      renderLayout('/employees/42/general');
      const nav = screen.getByRole('navigation');

      expect(
        within(nav).getByTestId('nav-employees').getAttribute('aria-current'),
      ).toBe('page');
      expect(
        within(nav).getByTestId('nav-dashboard').hasAttribute('aria-current'),
      ).toBe(false);
    });

    it('should open the Settings group to show its pages', async () => {
      const user = userEvent.setup();
      renderLayout();
      const nav = screen.getByRole('navigation');
      const settings = within(nav).getByTestId('nav-settings');

      expect(settings.getAttribute('aria-expanded')).toBe('false');
      expect(within(nav).queryByTestId('nav-clinic-settings')).toBeNull();

      await user.click(settings);

      expect(settings.getAttribute('aria-expanded')).toBe('true');
      for (const [label, routePath] of settingsLinks) {
        expect(within(nav).getByTestId(label).getAttribute('href')).toBe(
          routePath,
        );
      }

      await user.click(within(nav).getByTestId('nav-clinic-settings'));

      expect(
        await screen.findByTestId('page-nav-clinic-settings'),
      ).toBeTruthy();
      expect(
        within(nav)
          .getByTestId('nav-clinic-settings')
          .getAttribute('aria-current'),
      ).toBe('page');
    });

    it('should open the Settings group on its pages and mark the page active', () => {
      renderLayout('/settings/clinic/general');
      const nav = screen.getByRole('navigation');

      expect(
        within(nav).getByTestId('nav-settings').getAttribute('aria-expanded'),
      ).toBe('true');
      expect(
        within(nav)
          .getByTestId('nav-clinic-settings')
          .getAttribute('aria-current'),
      ).toBe('page');
    });

    it('should link the Settings group to its first page in the collapsed rail', async () => {
      const user = userEvent.setup();
      renderLayout();

      await user.click(screen.getByTestId('nav-rail-toggle'));

      const nav = screen.getByRole('navigation');
      expect(within(nav).getByTestId('nav-settings').getAttribute('href')).toBe(
        '/settings/clinic',
      );
      expect(within(nav).queryByTestId('nav-clinic-settings')).toBeNull();
    });

    it('should hide items the role may not open', async () => {
      await signIn('receptionist');
      renderLayout();
      const nav = screen.getByRole('navigation');

      expect(within(nav).getByTestId('nav-patients')).toBeTruthy();
      expect(within(nav).queryByTestId('nav-settings')).toBeNull();
      expect(within(nav).queryByTestId('nav-permissions')).toBeNull();
      // Its only items are gone, so the System section is dropped too.
      expect(within(nav).queryByText('nav-system')).toBeNull();
    });

    it('should hide labels when the rail collapses and show them again', async () => {
      const user = userEvent.setup();
      renderLayout();
      const nav = screen.getByRole('navigation');

      await user.click(screen.getByTestId('nav-rail-toggle'));

      expect(
        screen.getByTestId('nav-rail').getAttribute('data-collapsed'),
      ).toBe('true');
      expect(
        within(nav).getByText('nav-main').getAttribute('aria-hidden'),
      ).toBe('true');
      expect(
        within(nav).getByText('nav-dashboard').getAttribute('aria-hidden'),
      ).toBe('true');
      expect(
        within(nav).getByTestId('nav-dashboard').getAttribute('title'),
      ).toBe('nav-dashboard');

      await user.click(screen.getByTestId('nav-rail-toggle'));

      expect(
        screen.getByTestId('nav-rail').hasAttribute('data-collapsed'),
      ).toBe(false);
      expect(
        within(nav).getByText('nav-dashboard').hasAttribute('aria-hidden'),
      ).toBe(false);
    });
  });

  describe('mobile drawer', () => {
    beforeEach(() => {
      setScreen('mobile');
    });

    it('should open the drawer from the burger and close it after a link', async () => {
      const user = userEvent.setup();
      renderLayout();

      expect(screen.queryByTestId('nav-dashboard')).toBeNull();
      expect(screen.queryByTestId('nav-rail-toggle')).toBeNull();

      await user.click(screen.getByTestId('nav-open'));

      const patients = await screen.findByTestId('nav-patients');
      expect(patients.getAttribute('href')).toBe('/patients');

      await user.click(patients);

      expect(await screen.findByTestId('page-nav-patients')).toBeTruthy();
      await waitFor(() => {
        expect(screen.queryByTestId('nav-patients')).toBeNull();
      });
    });
  });
});
