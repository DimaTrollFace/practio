import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import {
  loadForgotPasswordPage,
  loadLoginPage,
  loadResetPasswordPage,
} from '@/pages/auth';
import {
  loadClinicSettingsGeneralTab,
  loadClinicSettingsLayout,
} from '@/pages/clinic-settings';
import {
  loadEmployeeCreatePage,
  loadEmployeeGeneralTab,
  loadEmployeeLayout,
  loadEmployeeSchedulesTab,
  loadEmployeesPage,
} from '@/pages/employees';
import { loadCalendarPage } from '@/pages/calendar';
import { loadNotFoundPage } from '@/pages/not-found';
import { loadPermissionsPage } from '@/pages/permissions';
import {
  loadLoginLayout,
  loadPrivateLayout,
  loadPublicLayout,
} from '@/app/layouts';
import { clearAccessToken } from '@/shared/api';
import { sessionApi, type CurrentUser } from '@/entities/session';
import { store } from '@/app/store';
import { stubResizeObserver } from '@/test/media';
import { createRouteConfig } from './route-config';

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
  role: 'admin',
};

const clinicSettings = {
  timeZone: 'Europe/Warsaw',
  title: 'Practio Clinic',
  description: 'Family clinic in Kyiv.',
  calendarStartTime: '08:00',
  calendarEndTime: '20:00',
  calendarStepMinutes: 30,
  updatedAt: '2026-01-02T03:04:05.000Z',
};

const grace = {
  id: '42',
  email: 'grace@example.com',
  firstName: 'Grace',
  lastName: 'Hopper',
  role: 'doctor',
  createdAt: '2026-01-02T03:04:05.000Z',
};

function pathOf(input: Parameters<typeof fetch>[0]): string {
  const url = input instanceof Request ? input.url : String(input);

  return new URL(url, window.location.origin).pathname;
}

// A guest gets 401 from every endpoint, refresh included.
function answerAsGuest() {
  fetchMock.mockImplementation(async () => new Response(null, { status: 401 }));
}

function answerAsSignedIn(user: CurrentUser) {
  fetchMock.mockImplementation(async (input) => {
    if (pathOf(input) === '/api/auth/me') {
      return new Response(JSON.stringify(user), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }

    if (pathOf(input) === '/api/users') {
      return new Response(
        JSON.stringify({ items: [grace], total: 1, limit: 10, offset: 0 }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }

    // The patients page loads one empty page and the genders for its filter.
    if (pathOf(input) === '/api/patients') {
      return new Response(
        JSON.stringify({ items: [], total: 0, limit: 10, offset: 0 }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }

    if (pathOf(input) === '/api/genders') {
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }

    // The employee page loads employee 42.
    if (pathOf(input) === '/api/users/42') {
      return new Response(JSON.stringify(grace), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }

    // The Schedules tab loads employee 42's working slots.
    if (pathOf(input) === '/api/users/42/working-slots') {
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }

    // The calendar loads the week's schedules and appointments.
    if (
      pathOf(input) === '/api/employee-schedules' ||
      pathOf(input) === '/api/appointments'
    ) {
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }

    // The clinic settings page and the calendar's grid load the settings.
    if (pathOf(input) === '/api/clinic-settings') {
      return new Response(JSON.stringify(clinicSettings), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }

    return new Response(null, { status: 401 });
  });
}

const openRouters: ReturnType<typeof createMemoryRouter>[] = [];

// Resolves once middleware and lazy routes have settled on a location.
async function open(path: string) {
  const router = createMemoryRouter(createRouteConfig(), {
    initialEntries: [path],
  });
  openRouters.push(router);
  render(<RouterProvider router={router} />);

  await waitFor(() => {
    expect(router.state.initialized).toBe(true);
    expect(router.state.navigation.state).toBe('idle');
  });

  return router;
}

describe('router guards', () => {
  // Cold lazy imports can take seconds under a parallel run. Load them once
  // here, so each test only waits on the guards.
  beforeAll(async () => {
    await Promise.all([
      loadPublicLayout(),
      loadLoginLayout(),
      loadPrivateLayout(),
      loadLoginPage(),
      loadForgotPasswordPage(),
      loadResetPasswordPage(),
      loadEmployeeCreatePage(),
      loadEmployeeLayout(),
      loadEmployeeGeneralTab(),
      loadEmployeeSchedulesTab(),
      loadEmployeesPage(),
      loadPermissionsPage(),
      loadCalendarPage(),
      loadClinicSettingsLayout(),
      loadClinicSettingsGeneralTab(),
      loadNotFoundPage(),
    ]);
  }, 30_000);

  beforeEach(() => {
    fetchMock.mockReset();
    clearAccessToken();
    store.dispatch(sessionApi.util.resetApiState());
  });

  afterEach(() => {
    openRouters.splice(0).forEach((router) => router.dispose());
  });

  describe('as a guest', () => {
    beforeEach(() => {
      answerAsGuest();
    });

    // The guard itself is unit-tested; one page with and one without a
    // permission show it is wired to the private routes.
    it.each(['/', '/patients'])('sends %s to login', async (path) => {
      const router = await open(path);

      expect(router.state.location.pathname).toBe('/login');
      expect(await screen.findByTestId('login-submit')).toBeTruthy();
    });

    it('sends an unknown URL to login', async () => {
      const router = await open('/no-such-page');

      expect(router.state.location.pathname).toBe('/login');
      expect(await screen.findByTestId('login-submit')).toBeTruthy();
    });

    it('opens the reset form from a reset link', async () => {
      const router = await open('/reset-password?token=reset-token');

      expect(router.state.location.pathname).toBe('/reset-password');
      expect(await screen.findByTestId('reset-password-submit')).toBeTruthy();
    });

    it('opens the forgot-password form', async () => {
      const router = await open('/forgot-password');

      expect(router.state.location.pathname).toBe('/forgot-password');
      expect(await screen.findByTestId('forgot-password-submit')).toBeTruthy();
    });
  });

  describe('as a signed-in user', () => {
    beforeEach(() => {
      answerAsSignedIn(ada);
    });

    it('opens a private page inside the private layout', async () => {
      const router = await open('/patients');

      expect(router.state.location.pathname).toBe('/patients');
      const link = await screen.findByTestId('nav-patients');
      expect(link.getAttribute('aria-current')).toBe('page');
    });

    it('sends a role without the permission to the dashboard', async () => {
      answerAsSignedIn({ ...ada, role: 'receptionist' });

      const router = await open('/settings');

      expect(router.state.location.pathname).toBe('/');
      expect(await screen.findByTestId('nav-dashboard')).toBeTruthy();
    });

    it('opens an employee on the General tab', async () => {
      const router = await open('/employees/42');

      // <Navigate> redirects after render, so open() can settle before it.
      await waitFor(() =>
        expect(router.state.location.pathname).toBe('/employees/42/general'),
      );
      expect(await screen.findByTestId('employee-general-form')).toBeTruthy();
    });

    it('opens the employees list', async () => {
      const router = await open('/employees');

      expect(router.state.location.pathname).toBe('/employees');
      expect(await screen.findByTestId('employees-table')).toBeTruthy();
    });

    it("opens an employee's Schedules tab", async () => {
      const router = await open('/employees/42/schedules');

      expect(router.state.location.pathname).toBe('/employees/42/schedules');
      expect(await screen.findByTestId('employee-schedules')).toBeTruthy();
    });

    it('opens the settings on the clinic General tab', async () => {
      const router = await open('/settings');

      // Two <Navigate> hops: /settings → /settings/clinic → its first tab.
      await waitFor(() =>
        expect(router.state.location.pathname).toBe('/settings/clinic/general'),
      );
      expect(
        await screen.findByTestId('clinic-settings-general-form'),
      ).toBeTruthy();
    });

    it('opens the calendar', async () => {
      // The calendar grid measures its width.
      stubResizeObserver();

      const router = await open('/calendar');

      expect(router.state.location.pathname).toBe('/calendar');
      expect(await screen.findByTestId('calendar-title')).toBeTruthy();
      expect(await screen.findByTestId('appointments-calendar')).toBeTruthy();

      // Only fetch stays stubbed for the whole file.
      vi.stubGlobal('ResizeObserver', undefined);
    });

    it.each(['/no-such-page', '/patients/1/no-such-tab'])(
      'shows the 404 page for %s inside the private layout',
      async (path) => {
        const router = await open(path);

        expect(router.state.location.pathname).toBe(path);
        expect(await screen.findByTestId('not-found')).toBeTruthy();
        expect(screen.getByTestId('not-found-path').textContent).toBe(path);
        expect(screen.getByTestId('nav-dashboard')).toBeTruthy();
        // Opened directly: nothing in the app to go back to.
        expect(screen.queryByTestId('not-found-back')).toBeNull();
      },
    );

    it('opens the permissions page', async () => {
      const router = await open('/permissions');

      expect(router.state.location.pathname).toBe('/permissions');
      expect(await screen.findByTestId('permissions-matrix')).toBeTruthy();
    });

    // /employees/new also matches /employees/:id; the stricter permission
    // must still apply.
    it('sends a role that may only read employees away from the new employee page', async () => {
      answerAsSignedIn({ ...ada, role: 'doctor' });

      const router = await open('/employees/new');

      expect(router.state.location.pathname).toBe('/');
      expect(await screen.findByTestId('nav-dashboard')).toBeTruthy();
    });

    it('opens the new employee page for a role that may create', async () => {
      const router = await open('/employees/new');

      expect(router.state.location.pathname).toBe('/employees/new');
      expect(await screen.findByTestId('employee-general-form')).toBeTruthy();
    });

    // A reset link opened while signed in also goes home: the guest
    // guard covers every auth page, not only login.
    it.each(['/login', '/reset-password?token=reset-token'])(
      'sends %s home',
      async (path) => {
        const router = await open(path);

        expect(router.state.location.pathname).toBe('/');
        expect(await screen.findByTestId('nav-dashboard')).toBeTruthy();
      },
    );
  });
});
