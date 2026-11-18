import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAccessToken } from '@/shared/api';
import { store } from '@/shared/store';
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

// Answers every users request with one row and the given total.
function respondWith(total: number) {
  fetchMock.mockImplementation(async () =>
    jsonResponse({ items: total ? [ada] : [], total, limit: 10, offset: 0 }),
  );
}

// The query of each users request, in order.
function usersQueries(): Record<string, string>[] {
  return fetchMock.mock.calls.map(([input]) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    return Object.fromEntries(url.searchParams);
  });
}

const lastQuery = () => usersQueries().at(-1);

function renderPage(url = '/employees') {
  renderWithProviders(
    <MemoryRouter initialEntries={[url]}>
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
