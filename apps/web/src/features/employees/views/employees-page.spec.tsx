import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAccessToken } from '@/shared/api';
import { sessionApi, type CurrentUser } from '@/shared/session';
import { store } from '@/shared/store';
import { HeaderSlotOutlet } from '@/shared/ui';
import { renderWithProviders } from '@/test/render';
import { employeesApi } from '../api/employees';
import { EmployeesPage } from './employees-page';

const { fetchMock } = vi.hoisted(() => {
  const fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock };
});

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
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

// Answers the current user, and every users request with one row and the given total.
function respondWith(total: number) {
  fetchMock.mockImplementation(async (input) =>
    urlOf(input).pathname === '/api/auth/me'
      ? jsonResponse(currentUser)
      : jsonResponse({
          items: total ? [ada] : [],
          total,
          limit: 10,
          offset: 0,
        }),
  );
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
      <EmployeesPage />
    </MemoryRouter>,
  );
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

  it('offers Add employee to a role that may create employees', async () => {
    respondWith(1);
    renderPage();

    const add = await screen.findByTestId('employees-add');
    expect(add.getAttribute('href')).toBe('/employees/new');
  });

  it('hides Add employee from a role that may only read employees', async () => {
    currentUser = { ...admin, role: 'doctor' };
    respondWith(1);
    renderPage();

    await waitFor(() => expect(bodyRows()).toHaveLength(1));
    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(
          ([input]) => urlOf(input).pathname === '/api/auth/me',
        ),
      ).toBe(true),
    );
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
});
