import { screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAccessToken } from '@/shared/api';
import { store } from '@/shared/store';
import { HeaderSlotOutlet } from '@/shared/ui';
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

/** Answers GET /api/users/u1 with `status`; every other request gets 401. */
function respond(status: number) {
  fetchMock.mockImplementation(async (input) => {
    const { pathname } = new URL((input as Request).url);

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

  it("titles the page with the employee's name", async () => {
    respond(200);
    renderSchedules();

    await waitFor(() =>
      expect(screen.getByTestId('employee-title').textContent).toBe(
        'Ada Lovelace',
      ),
    );
    expect(screen.getByTestId('employee-schedules')).toBeTruthy();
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
    expect(screen.getByTestId('employee-title').textContent).not.toBe(
      'Ada Lovelace',
    );
  });
});
