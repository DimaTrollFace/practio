import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAccessToken } from '@/shared/api';
import { sessionApi, type CurrentUser } from '@/shared/session';
import { store } from '@/shared/store';
import { HeaderSlotOutlet } from '@/shared/ui';
import { setScreen, stubResizeObserver } from '@/test/media';
import { renderWithProviders } from '@/test/render';
import { loadCurrentUser } from '@/test/session';
import { setupUser } from '@/test/user';
import { employeesApi } from '../api/employees';
import { EmployeesPage } from './employees-page';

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
  role: 'nurse',
  createdAt: '2026-01-02T03:04:05.000Z',
};

const admin: CurrentUser = {
  id: 'me',
  email: 'admin@example.com',
  firstName: 'Grace',
  lastName: 'Hopper',
  role: 'admin',
};

// Who is signed in; the Add button depends on the role.
let currentUser: CurrentUser = admin;

function urlOf(input: Parameters<typeof fetch>[0]): URL {
  return new URL(input instanceof Request ? input.url : String(input));
}

function methodOf(input: Parameters<typeof fetch>[0]): string {
  return input instanceof Request ? input.method : 'GET';
}

// Answers the current user, and every users request with one row and the
// given total. A delete answers `deleteStatus`; once one succeeds, the list
// comes back empty.
function respondWith(total: number, deleteStatus = 204) {
  let deleted = false;
  fetchMock.mockImplementation(async (input) => {
    if (urlOf(input).pathname === '/api/auth/me') {
      return jsonResponse(currentUser);
    }
    if (methodOf(input) === 'DELETE') {
      if (deleteStatus !== 204) {
        return jsonResponse({ statusCode: deleteStatus }, deleteStatus);
      }
      deleted = true;
      return new Response(null, { status: 204 });
    }
    const left = deleted ? 0 : total;
    return jsonResponse({
      items: left ? [ada] : [],
      total: left,
      limit: 10,
      offset: 0,
    });
  });
}

function deleteRequests() {
  return fetchMock.mock.calls.filter(([input]) => methodOf(input) === 'DELETE');
}

// The query of each users request, in order.
function usersQueries(): Record<string, string>[] {
  return fetchMock.mock.calls
    .map(([input]) => urlOf(input))
    .filter((url) => url.pathname === '/api/users')
    .map((url) => Object.fromEntries(url.searchParams));
}

const lastQuery = () => usersQueries().at(-1);

function renderPage(url = '/employees') {
  renderWithProviders(
    <MemoryRouter initialEntries={[url]}>
      <HeaderSlotOutlet />
      <HeaderSlotOutlet name="actions" data-testid="actions-slot" />
      <EmployeesPage />
    </MemoryRouter>,
  );
}

/** As on a phone; the actions row under the bar measures itself. */
function setSmallScreen() {
  setScreen('mobile');
  stubResizeObserver();
}

function bodyRows() {
  const table = screen.getByTestId('employees-table');
  const [, body] = within(table).getAllByRole('rowgroup');
  return within(body).queryAllByRole('row');
}

describe('EmployeesPage', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    clearAccessToken();
    store.dispatch(employeesApi.util.resetApiState());
    store.dispatch(sessionApi.util.resetApiState());
    currentUser = admin;
  });

  afterEach(() => {
    // Keep `fetch` stubbed for the whole file; only undo the screen size.
    vi.stubGlobal('matchMedia', undefined);
    vi.stubGlobal('ResizeObserver', undefined);
  });

  it('offers Add employee to a role that may create employees', async () => {
    respondWith(1);
    renderPage();

    const add = await screen.findByTestId('employees-add');
    expect(add.getAttribute('href')).toBe('/employees/new');
  });

  it('hides Add employee from a role that may only read employees', async () => {
    currentUser = { ...admin, role: 'doctor' };
    respondWith(1);
    await loadCurrentUser();
    renderPage();

    await waitFor(() => expect(bodyRows()).toHaveLength(1));
    expect(screen.queryByTestId('employees-add')).toBeNull();
  });

  it("links each row's edit button to the employee's General tab", async () => {
    respondWith(1);
    renderPage();

    await waitFor(() => expect(bodyRows()).toHaveLength(1));
    const edit = within(bodyRows()[0]).getByTestId('employee-edit');
    expect(edit.getAttribute('href')).toBe('/employees/u1/general');
  });

  it('renders the employees the API returns', async () => {
    respondWith(1);
    renderPage();

    await waitFor(() => expect(bodyRows()).toHaveLength(1));
    expect(bodyRows()[0].textContent).toContain('Ada Lovelace');
    expect(screen.queryByTestId('list-result-empty')).toBeNull();
  });

  it('shows cards instead of the table on a small screen', async () => {
    setSmallScreen();
    respondWith(1);
    renderPage();

    const [card] = await screen.findAllByTestId('employee-card');
    expect(card.textContent).toContain('Ada Lovelace');
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('offers Add employee in the row under the bar on a small screen', async () => {
    setSmallScreen();
    respondWith(1);
    await loadCurrentUser();
    renderPage();

    const add = await within(screen.getByTestId('actions-slot')).findByTestId(
      'employees-add',
    );
    expect(add.getAttribute('href')).toBe('/employees/new');
  });

  it('shows the empty state when nothing matches', async () => {
    respondWith(0);
    renderPage();

    expect(await screen.findByTestId('list-result-empty')).toBeTruthy();
  });

  it('requests the page and page size from the URL', async () => {
    respondWith(100);
    renderPage('/employees?p=2&t=25');

    await waitFor(() =>
      expect(lastQuery()).toMatchObject({ limit: '25', offset: '25' }),
    );
  });

  it('goes back to the first page when the page size changes', async () => {
    const user = userEvent.setup();
    respondWith(200);
    renderPage('/employees?p=3');
    await waitFor(() => expect(lastQuery()).toMatchObject({ offset: '20' }));

    await user.click(
      within(screen.getByTestId('pagination-page-size')).getByRole('combobox'),
    );
    await user.click(screen.getByRole('option', { name: '50' }));

    await waitFor(() =>
      expect(lastQuery()).toMatchObject({ limit: '50', offset: '0' }),
    );
  });

  it('searches from the filter and starts on the first page', async () => {
    const user = userEvent.setup();
    respondWith(200);
    renderPage('/employees?p=2');
    await waitFor(() => expect(lastQuery()).toMatchObject({ offset: '10' }));

    const search = within(screen.getByTestId('employees-search')).getByRole(
      'textbox',
    );
    await user.type(search, 'ada{Enter}');

    await waitFor(() =>
      expect(lastQuery()).toMatchObject({ search: 'ada', offset: '0' }),
    );
  });

  it('filters by the picked role and starts on the first page', async () => {
    const user = setupUser();
    respondWith(200);
    renderPage('/employees?p=2');
    await waitFor(() => expect(lastQuery()).toMatchObject({ offset: '10' }));

    await user.click(
      within(screen.getByTestId('employees-role')).getByRole('combobox'),
    );
    await user.click(screen.getByRole('option', { name: 'role-doctor' }));

    await waitFor(() =>
      expect(lastQuery()).toMatchObject({ role: 'doctor', offset: '0' }),
    );
  });

  it('sorts by a clicked column header', async () => {
    const user = setupUser();
    respondWith(1);
    renderPage();
    await waitFor(() => expect(bodyRows()).toHaveLength(1));
    expect(lastQuery()).not.toHaveProperty('orderBy');

    const [nameHeader] = within(
      screen.getByTestId('employees-table'),
    ).getAllByRole('columnheader');
    await user.click(within(nameHeader).getByRole('button'));

    await waitFor(() =>
      expect(lastQuery()).toMatchObject({ orderBy: 'name', order: 'asc' }),
    );
  });

  it('requests the next page from the pager', async () => {
    const user = setupUser();
    respondWith(30);
    renderPage();
    await waitFor(() => expect(lastQuery()).toMatchObject({ offset: '0' }));

    await user.click(
      within(screen.getByTestId('pagination-pages')).getByRole('button', {
        name: /page 2/i,
      }),
    );

    await waitFor(() => expect(lastQuery()).toMatchObject({ offset: '10' }));
  });

  describe('delete', () => {
    const isDeleteDisabled = () =>
      within(bodyRows()[0])
        .getByTestId<HTMLButtonElement>('employee-delete')
        .hasAttribute('disabled');

    async function openDeleteDialog(user: ReturnType<typeof setupUser>) {
      // Enabled once the current user has loaded.
      await waitFor(() => expect(isDeleteDisabled()).toBe(false));
      await user.click(within(bodyRows()[0]).getByTestId('employee-delete'));
      return screen.findByTestId('confirm-dialog');
    }

    it('disables delete for a role that may only read employees', async () => {
      currentUser = { ...admin, role: 'doctor' };
      respondWith(1);
      await loadCurrentUser();
      renderPage();

      await waitFor(() => expect(bodyRows()).toHaveLength(1));
      expect(isDeleteDisabled()).toBe(true);
    });

    it("disables delete on the signed-in user's own row", async () => {
      currentUser = { ...admin, id: ada.id };
      respondWith(1);
      await loadCurrentUser();
      renderPage();

      await waitFor(() => expect(bodyRows()).toHaveLength(1));
      expect(isDeleteDisabled()).toBe(true);
    });

    it('asks first and sends nothing when declined', async () => {
      const user = setupUser();
      respondWith(1);
      renderPage();

      await openDeleteDialog(user);
      await user.click(screen.getByTestId('confirm-dialog-decline'));

      await waitFor(() =>
        expect(screen.queryByTestId('confirm-dialog')).toBeNull(),
      );
      expect(deleteRequests()).toHaveLength(0);
    });

    it('deletes on agree, refreshes the list and confirms', async () => {
      const user = setupUser();
      respondWith(1);
      renderPage();

      await openDeleteDialog(user);
      await user.click(screen.getByTestId('confirm-dialog-agree'));

      expect(await screen.findByText('employee-deleted')).toBeTruthy();
      const [[input]] = deleteRequests();
      expect(urlOf(input).pathname).toBe('/api/users/u1');
      expect(await screen.findByTestId('list-result-empty')).toBeTruthy();
      await waitFor(() =>
        expect(screen.queryByTestId('confirm-dialog')).toBeNull(),
      );
    });

    it('explains a refused self-delete', async () => {
      const user = setupUser();
      respondWith(1, 409);
      renderPage();

      await openDeleteDialog(user);
      await user.click(screen.getByTestId('confirm-dialog-agree'));

      expect(await screen.findByText('employee-delete-self')).toBeTruthy();
      expect(bodyRows()).toHaveLength(1);
    });

    it('reports any other failure', async () => {
      const user = setupUser();
      respondWith(1, 500);
      renderPage();

      await openDeleteDialog(user);
      await user.click(screen.getByTestId('confirm-dialog-agree'));

      expect(await screen.findByText('employee-delete-failed')).toBeTruthy();
    });
  });

  it('moves to the last page when the current one is past the end', async () => {
    respondWith(10);
    renderPage('/employees?p=3');

    await waitFor(() => expect(lastQuery()).toMatchObject({ offset: '0' }));
  });
});
