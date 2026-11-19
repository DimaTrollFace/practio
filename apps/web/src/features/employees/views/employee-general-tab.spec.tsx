import { Role } from '@practio/permissions';
import { screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAccessToken } from '@/shared/api';
import { sessionApi, type CurrentUser } from '@/shared/session';
import { store } from '@/shared/store';
import { HeaderSlotOutlet } from '@/shared/ui';
import { renderWithProviders } from '@/test/render';
import { loadCurrentUser } from '@/test/session';
import { setupUser } from '@/test/user';
import { employeesApi } from '../api/employees';
import { EmployeeGeneralTab } from './employee-general-tab';
import { EmployeeLayout } from './employee-layout';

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

const ada = {
  id: 'u1',
  email: 'ada@example.com',
  firstName: 'Ada',
  lastName: 'Lovelace',
  role: 'doctor',
  createdAt: '2026-01-02T03:04:05.000Z',
};

const admin: CurrentUser = {
  id: 'me',
  email: 'admin@example.com',
  firstName: 'Grace',
  lastName: 'Hopper',
  role: 'admin',
};

interface Answers {
  currentUser?: CurrentUser;
  /** Status of GET /api/users/u1. */
  loadStatus?: number;
  /** Status of PATCH /api/users/u1. */
  saveStatus?: number;
  /** Status of DELETE /api/users/u1; once it succeeds, loads answer 404. */
  deleteStatus?: number;
}

function respond({
  currentUser = admin,
  loadStatus = 200,
  saveStatus = 200,
  deleteStatus = 204,
}: Answers = {}) {
  // The stored employee, so a refetch after a save returns the saved values.
  let stored = ada;
  let deleted = false;

  fetchMock.mockImplementation(async (input) => {
    const request = input as Request;
    const { pathname } = new URL(request.url);

    if (pathname === '/api/auth/me') return jsonResponse(currentUser);
    if (request.method === 'DELETE') {
      if (deleteStatus !== 204) return jsonResponse(null, deleteStatus);
      deleted = true;
      return new Response(null, { status: 204 });
    }
    if (deleted) return jsonResponse(null, 404);
    if (request.method === 'PATCH') {
      if (saveStatus !== 200) return jsonResponse(null, saveStatus);
      stored = { ...stored, ...(await request.clone().json()) };
      return jsonResponse(stored);
    }
    return loadStatus === 200
      ? jsonResponse(stored)
      : jsonResponse(null, loadStatus);
  });
}

const patchRequests = () =>
  fetchMock.mock.calls
    .map(([input]) => input as Request)
    .filter((request) => request.method === 'PATCH');

const deleteRequests = () =>
  fetchMock.mock.calls
    .map(([input]) => input as Request)
    .filter((request) => request.method === 'DELETE');

const openRouters: ReturnType<typeof createMemoryRouter>[] = [];

// The list below the employee in history, as after clicking Edit.
function renderPage() {
  const router = createMemoryRouter(
    [
      { path: '/employees', element: <div data-testid="employees-list" /> },
      {
        path: '/employees/:id',
        element: (
          <>
            <HeaderSlotOutlet />
            <EmployeeLayout />
          </>
        ),
        children: [{ path: 'general', element: <EmployeeGeneralTab /> }],
      },
    ],
    {
      initialEntries: ['/employees?p=2', '/employees/u1/general'],
      initialIndex: 1,
    },
  );
  openRouters.push(router);
  renderWithProviders(<RouterProvider router={router} />);
  return router;
}

const textbox = (testId: string) =>
  within(screen.getByTestId(testId)).getByRole('textbox');

const form = () => screen.findByTestId('employee-general-form');

const submitButton = () =>
  screen.getByTestId<HTMLButtonElement>('employee-submit');

// Read-only until the current user's permissions load; in the app they are
// loaded before any private page renders.
const editableForm = () =>
  waitFor(() => expect(submitButton().disabled).toBe(false));

describe('EmployeeGeneralTab', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    clearAccessToken();
    store.dispatch(employeesApi.util.resetApiState());
    store.dispatch(sessionApi.util.resetApiState());
  });

  afterEach(() => {
    openRouters.splice(0).forEach((router) => router.dispose());
  });

  it("shows the employee's name and current details", async () => {
    respond();
    renderPage();

    await form();
    expect(screen.getByTestId('employee-title').textContent).toBe(
      'Ada Lovelace',
    );
    expect((textbox('employee-first-name') as HTMLInputElement).value).toBe(
      'Ada',
    );
    expect((textbox('employee-last-name') as HTMLInputElement).value).toBe(
      'Lovelace',
    );
    expect((textbox('employee-email') as HTMLInputElement).value).toBe(
      'ada@example.com',
    );
    // The layout and the tab share one request.
    const employeeLoads = fetchMock.mock.calls.filter(
      ([input]) =>
        (input as Request).method === 'GET' &&
        new URL((input as Request).url).pathname === '/api/users/u1',
    );
    expect(employeeLoads).toHaveLength(1);
  });

  it('saves the changes and leaves without asking afterwards', async () => {
    const user = setupUser();
    respond();
    const router = renderPage();
    await editableForm();

    await user.clear(textbox('employee-last-name'));
    await user.type(textbox('employee-last-name'), 'King');
    await user.click(screen.getByTestId('employee-submit'));

    await waitFor(() => expect(patchRequests()).toHaveLength(1));
    await expect(patchRequests()[0].json()).resolves.toEqual({
      firstName: 'Ada',
      lastName: 'King',
      email: 'ada@example.com',
      role: Role.Doctor,
    });
    await waitFor(() =>
      expect(screen.getByTestId('employee-title').textContent).toBe('Ada King'),
    );

    // Saved, so nothing is lost: Back goes straight to the list.
    await user.click(screen.getByTestId('employee-back'));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/employees'),
    );
    expect(router.state.location.search).toBe('?p=2');
    expect(screen.queryByTestId('unsaved-changes-dialog')).toBeNull();
  });

  // The defaults are built from the response; they must match what the form
  // holds, or the guard would ask about changes nobody made.
  it('leaves an untouched form without asking', async () => {
    const user = setupUser();
    respond();
    const router = renderPage();
    await editableForm();

    await user.click(screen.getByTestId('employee-back'));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/employees'),
    );
    expect(screen.queryByTestId('unsaved-changes-dialog')).toBeNull();
  });

  it('marks the email when another employee already has it', async () => {
    const user = setupUser();
    respond({ saveStatus: 409 });
    renderPage();
    await editableForm();

    await user.clear(textbox('employee-email'));
    await user.type(textbox('employee-email'), 'grace@example.com');
    await user.click(screen.getByTestId('employee-submit'));

    await waitFor(() =>
      expect(textbox('employee-email').getAttribute('aria-invalid')).toBe(
        'true',
      ),
    );
  });

  it('keeps the changes when saving fails', async () => {
    const user = setupUser();
    respond({ saveStatus: 500 });
    renderPage();
    await editableForm();

    await user.type(textbox('employee-first-name'), 'x');
    await user.click(screen.getByTestId('employee-submit'));
    await waitFor(() => expect(patchRequests()).toHaveLength(1));

    // Still dirty: leaving asks first.
    await user.click(screen.getByTestId('employee-back'));
    expect(await screen.findByTestId('unsaved-changes-dialog')).toBeTruthy();
  });

  it('shows the details read-only to a role that may not edit', async () => {
    respond({ currentUser: { ...admin, role: 'doctor' } });
    await loadCurrentUser();
    renderPage();
    await form();

    expect(submitButton().disabled).toBe(true);
    expect(textbox('employee-first-name').hasAttribute('readonly')).toBe(true);
    expect(textbox('employee-email').hasAttribute('readonly')).toBe(true);
  });

  it('says so when the employee does not exist', async () => {
    respond({ loadStatus: 404 });
    renderPage();

    expect(await screen.findByTestId('employee-not-found')).toBeTruthy();
    expect(screen.queryByTestId('employee-general-form')).toBeNull();
  });

  it('leads back to the list from a missing employee', async () => {
    const user = setupUser();
    respond({ loadStatus: 404 });
    const router = renderPage();

    await user.click(await screen.findByTestId('employee-not-found-back'));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/employees'),
    );
    expect(router.state.location.search).toBe('?p=2');
  });

  it('says so when the employee fails to load', async () => {
    respond({ loadStatus: 500 });
    renderPage();

    expect(await screen.findByTestId('employee-load-failed')).toBeTruthy();
    expect(screen.queryByTestId('employee-general-form')).toBeNull();
  });

  it('loads the employee again on retry', async () => {
    const user = setupUser();
    respond({ loadStatus: 500 });
    renderPage();
    await screen.findByTestId('employee-load-failed');

    // The server is back.
    respond();
    await user.click(screen.getByTestId('employee-retry'));

    expect(await form()).toBeTruthy();
    expect(screen.queryByTestId('employee-load-failed')).toBeNull();
  });

  describe('delete', () => {
    const deleteButton = () =>
      screen.getByTestId<HTMLButtonElement>('employee-delete');

    async function confirmDelete(user: ReturnType<typeof setupUser>) {
      await waitFor(() => expect(deleteButton().disabled).toBe(false));
      await user.click(deleteButton());
      await user.click(await screen.findByTestId('confirm-dialog-agree'));
    }

    it('deletes after confirming and leaves for the list without asking', async () => {
      const user = setupUser();
      respond();
      const router = renderPage();
      await editableForm();
      // Unsaved edits don't matter once the employee is gone.
      await user.type(textbox('employee-first-name'), 'x');

      await confirmDelete(user);

      await waitFor(() =>
        expect(router.state.location.pathname).toBe('/employees'),
      );
      expect(new URL(deleteRequests()[0].url).pathname).toBe('/api/users/u1');
      expect(screen.queryByTestId('unsaved-changes-dialog')).toBeNull();
      expect(await screen.findByText('employee-deleted')).toBeTruthy();
    });

    it('stays on the employee when the delete fails', async () => {
      const user = setupUser();
      respond({ deleteStatus: 500 });
      const router = renderPage();
      await editableForm();

      await confirmDelete(user);

      expect(await screen.findByText('employee-delete-failed')).toBeTruthy();
      expect(router.state.location.pathname).toBe('/employees/u1/general');
      expect(screen.getByTestId('employee-general-form')).toBeTruthy();
    });

    it('is disabled for a role that may not edit', async () => {
      respond({ currentUser: { ...admin, role: 'doctor' } });
      await loadCurrentUser();
      renderPage();
      await form();

      expect(deleteButton().disabled).toBe(true);
    });

    it("is disabled on the signed-in user's own account", async () => {
      respond({ currentUser: { ...admin, id: ada.id } });
      await loadCurrentUser();
      renderPage();
      // Editing is allowed; only deleting yourself is not.
      await editableForm();

      expect(deleteButton().disabled).toBe(true);
    });
  });
});
