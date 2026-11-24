import { screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAccessToken } from '@/shared/api';
import { store } from '@/app/store';
import { HeaderSlotOutlet } from '@/shared/components/header-slot';
import { renderWithProviders } from '@/test/render';
import { employeesApi } from '../api/employees';
import { EmployeeLayout } from './employee-layout';
import { EmployeeSchedulesTab } from './employee-schedules-tab';

const { fetchMock } = vi.hoisted(() => {
  const fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock };
});

const ada = {
  id: 'u1',
  email: 'ada@example.com',
  firstName: 'Ada',
  lastName: 'Lovelace',
  role: 'doctor',
  createdAt: '2026-01-02T03:04:05.000Z',
};

/**
 * Answers GET /api/users/u1 with `status` and the Schedules tab's slots with
 * an empty week; every other request gets 401.
 */
function respond(status: number) {
  fetchMock.mockImplementation(async (input) => {
    const { pathname } = new URL((input as Request).url);

    if (pathname === '/api/users/u1/working-slots') {
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }

    if (pathname !== '/api/users/u1')
      return new Response(null, { status: 401 });

    return new Response(status === 200 ? JSON.stringify(ada) : null, {
      status,
      headers: { 'content-type': 'application/json' },
    });
  });
}

const openRouters: ReturnType<typeof createMemoryRouter>[] = [];

function renderSchedules() {
  const router = createMemoryRouter(
    [
      {
        path: '/employees/:id',
        element: (
          <>
            <HeaderSlotOutlet />
            <EmployeeLayout />
          </>
        ),
        children: [{ path: 'schedules', element: <EmployeeSchedulesTab /> }],
      },
    ],
    { initialEntries: ['/employees/u1/schedules'] },
  );
  openRouters.push(router);
  renderWithProviders(<RouterProvider router={router} />);
}

describe('EmployeeLayout', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    clearAccessToken();
    store.dispatch(employeesApi.util.resetApiState());
  });

  afterEach(() => {
    openRouters.splice(0).forEach((router) => router.dispose());
  });

  // Each tab owns its data, so a failed employee load hides no tab.
  it('renders the tab when the employee fails to load', async () => {
    respond(500);
    renderSchedules();

    expect(await screen.findByTestId('employee-schedules')).toBeTruthy();
    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(
          ([input]) =>
            new URL((input as Request).url).pathname === '/api/users/u1',
        ),
      ).toBe(true),
    );
    // No name to show: the generic title stays.
    expect(screen.getByTestId('employee-title').textContent).toBe(
      'employee-title',
    );
  });
});
