import { ROLES } from '@practio/permissions';
import { screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { baseApi, clearAccessToken } from '@/shared/api';
import { store } from '@/app/store';
import { HeaderSlotOutlet } from '@/shared/components/header-slot';
import { renderWithProviders } from '@/test/render';
import { setupUser } from '@/test/user';
import { EmployeeCreatePage } from './employee-create-page';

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

const created = {
  id: 'u9',
  email: 'ada@example.com',
  firstName: 'Ada',
  lastName: 'Lovelace',
  role: ROLES[0],
  createdAt: '2026-11-18T10:00:00.000Z',
};

// Answers the create request with the given status.
function respondToCreate(status: number, code?: string) {
  fetchMock.mockImplementation(async () => {
    const isCreated = status === 201;
    if (isCreated) return jsonResponse(created, 201);

    return jsonResponse({ statusCode: status, code }, status);
  });
}

function checkIsCreateRequest(input: Parameters<typeof fetch>[0]): boolean {
  return (
    input instanceof Request &&
    input.method === 'POST' &&
    new URL(input.url).pathname === '/api/users'
  );
}

const createRequests = () =>
  fetchMock.mock.calls.map(([input]) => input).filter(checkIsCreateRequest);

const openRouters: ReturnType<typeof createMemoryRouter>[] = [];

// The list sits below the new page in history, as after clicking Add.
function renderPage(listUrl = '/employees') {
  const router = createMemoryRouter(
    [
      { path: '/employees', element: <div data-testid="employees-list" /> },
      {
        path: '/employees/new',
        element: (
          <>
            <HeaderSlotOutlet />
            <EmployeeCreatePage />
          </>
        ),
      },
      {
        path: '/employees/:id/general',
        element: <div data-testid="employee-general" />,
      },
    ],
    { initialEntries: [listUrl, '/employees/new'], initialIndex: 1 },
  );
  openRouters.push(router);
  renderWithProviders(<RouterProvider router={router} />);
  return router;
}

const textbox = (testId: string) =>
  within(screen.getByTestId(testId)).getByRole('textbox');

async function fillForm(user: UserEvent) {
  await user.type(textbox('employee-first-name'), 'Ada');
  await user.type(textbox('employee-last-name'), 'Lovelace');
  await user.type(textbox('employee-email'), ' Ada@Example.com ');
  // The first role in the list, without matching on its translated name.
  await user.click(
    within(screen.getByTestId('employee-role')).getByRole('combobox'),
  );
  await user.keyboard('{ArrowDown}{Enter}');
}

describe('EmployeeCreatePage', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    clearAccessToken();
    store.dispatch(baseApi.util.resetApiState());
  });

  afterEach(() => {
    openRouters.splice(0).forEach((router) => router.dispose());
  });

  // Fills and submits the whole form: every keystroke re-renders it, which
  // takes about 4-5 s when the full suite loads the machine.
  it('creates the employee and replaces the new page with its General tab', async () => {
    const user = setupUser();
    respondToCreate(201);
    const router = renderPage();

    await fillForm(user);
    await user.click(screen.getByTestId('employee-submit'));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/employees/u9/general'),
    );
    expect(router.state.historyAction).toBe('REPLACE');
    expect(screen.queryByTestId('unsaved-changes-dialog')).toBeNull();

    const [request] = createRequests();
    await expect((request as Request).json()).resolves.toEqual({
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@example.com',
      role: ROLES[0],
    });
  }, 10_000);

  it('sends nothing while a required field is empty', async () => {
    const user = setupUser();
    respondToCreate(201);
    const router = renderPage();

    await user.click(screen.getByTestId('employee-submit'));

    await waitFor(() =>
      expect(textbox('employee-first-name').getAttribute('aria-invalid')).toBe(
        'true',
      ),
    );
    expect(createRequests()).toHaveLength(0);
    expect(router.state.location.pathname).toBe('/employees/new');
  });

  it('marks the email when another employee already has it', async () => {
    const user = setupUser();
    respondToCreate(409, 'user-email-taken');
    const router = renderPage();

    await fillForm(user);
    await user.click(screen.getByTestId('employee-submit'));

    await waitFor(() =>
      expect(textbox('employee-email').getAttribute('aria-invalid')).toBe(
        'true',
      ),
    );
    expect(router.state.location.pathname).toBe('/employees/new');
  });

  it('stays on the form when the server fails', async () => {
    const user = setupUser();
    respondToCreate(500);
    const router = renderPage();

    await fillForm(user);
    await user.click(screen.getByTestId('employee-submit'));

    await waitFor(() => expect(createRequests()).toHaveLength(1));
    await waitFor(() =>
      expect(
        screen.getByTestId('employee-submit').hasAttribute('disabled'),
      ).toBe(false),
    );
    expect(router.state.location.pathname).toBe('/employees/new');
    expect(textbox('employee-email').getAttribute('aria-invalid')).toBe(
      'false',
    );
  });

  it('asks before leaving with unsaved changes', async () => {
    const user = setupUser();
    const router = renderPage();

    await user.type(textbox('employee-first-name'), 'Ada');
    await user.click(screen.getByTestId('employee-cancel'));

    expect(await screen.findByTestId('unsaved-changes-dialog')).toBeTruthy();
    await user.click(screen.getByTestId('unsaved-changes-stay'));
    await waitFor(() =>
      expect(screen.queryByTestId('unsaved-changes-dialog')).toBeNull(),
    );
    expect(router.state.location.pathname).toBe('/employees/new');

    await user.click(screen.getByTestId('employee-back'));
    await user.click(await screen.findByTestId('unsaved-changes-leave'));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/employees'),
    );
  });

  it('cancels back to the list with the filters it had', async () => {
    const user = setupUser();
    const router = renderPage('/employees?search=ada&r=doctor&p=2');

    await user.click(screen.getByTestId('employee-cancel'));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/employees'),
    );
    expect(router.state.location.search).toBe('?search=ada&r=doctor&p=2');
  });

  it('leaves an untouched form without asking', async () => {
    const user = setupUser();
    const router = renderPage();

    await user.click(screen.getByTestId('employee-cancel'));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/employees'),
    );
    expect(screen.queryByTestId('unsaved-changes-dialog')).toBeNull();
  });
});
