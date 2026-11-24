import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { baseApi, clearAccessToken } from '@/shared/api';
import type { CurrentUser } from '@/entities/session';
import { store } from '@/app/store';
import { HeaderSlotOutlet } from '@/shared/components/header-slot';
import { setScreen, stubResizeObserver } from '@/test/media';
import { pageButton } from '@/test/pagination';
import { renderWithProviders } from '@/test/render';
import { columnHeader } from '@/test/table';
import { setupUser } from '@/test/user';
import { PatientsPage } from './patients-page';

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

const FEMALE_ID = '0b8f8d5e-6c1a-4e5e-9a43-3f7c2d1e0a9b';

const ada = {
  id: 'p1',
  firstName: 'Ada',
  lastName: 'Lovelace',
  middleName: null,
  dateOfBirth: '1990-05-17',
  genderId: FEMALE_ID,
  phone: '+380 44 123 4567',
  email: 'ada@example.com',
  address: null,
  notes: null,
  createdAt: '2026-01-02T03:04:05.000Z',
  updatedAt: '2026-01-02T03:04:05.000Z',
};

const admin: CurrentUser = {
  id: 'me',
  email: 'admin@example.com',
  firstName: 'Grace',
  lastName: 'Hopper',
  role: 'admin',
};

function urlOf(input: Parameters<typeof fetch>[0]): URL {
  return new URL(input instanceof Request ? input.url : String(input));
}

function methodOf(input: Parameters<typeof fetch>[0]): string {
  return input instanceof Request ? input.method : 'GET';
}

// Answers the current user, the genders, and every patients request with one
// row and the given total, or with `listStatus` when it is an error. Once a
// delete succeeds, the list comes back empty.
function respondWith(total: number, { listStatus = 200 } = {}) {
  let isDeleted = false;
  fetchMock.mockImplementation(async (input) => {
    const { pathname } = urlOf(input);
    if (pathname === '/api/auth/me') return jsonResponse(admin);
    if (pathname === '/api/genders') {
      return jsonResponse([{ id: FEMALE_ID, title: 'Female' }]);
    }
    if (methodOf(input) === 'DELETE') {
      isDeleted = true;
      return new Response(null, { status: 204 });
    }
    if (listStatus !== 200) {
      return jsonResponse({ statusCode: listStatus }, listStatus);
    }
    const left = isDeleted ? 0 : total;
    return jsonResponse({
      items: left ? [ada] : [],
      total: left,
      limit: 10,
      offset: 0,
    });
  });
}

const deleteRequests = () =>
  fetchMock.mock.calls.filter(([input]) => methodOf(input) === 'DELETE');

// The query of each patients list request, in order.
function patientsQueries(): Record<string, string>[] {
  return fetchMock.mock.calls
    .map(([input]) => urlOf(input))
    .filter((url) => url.pathname === '/api/patients')
    .map((url) => Object.fromEntries(url.searchParams));
}

const lastQuery = () => patientsQueries().at(-1);

function renderPage(url = '/patients') {
  renderWithProviders(
    <MemoryRouter initialEntries={[url]}>
      <HeaderSlotOutlet />
      <HeaderSlotOutlet name="actions" data-testid="actions-slot" />
      <PatientsPage />
    </MemoryRouter>,
  );
}

function bodyRows() {
  const table = screen.getByTestId('patients-table');
  const [, body] = within(table).getAllByRole('rowgroup');
  return within(body).queryAllByRole('row');
}

describe('PatientsPage', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    clearAccessToken();
    store.dispatch(baseApi.util.resetApiState());
  });

  afterEach(() => {
    // Keep `fetch` stubbed for the whole file; only undo the screen size.
    vi.stubGlobal('matchMedia', undefined);
    vi.stubGlobal('ResizeObserver', undefined);
  });

  it('offers Add patient to a role that may create patients', async () => {
    respondWith(1);
    renderPage();

    const add = await screen.findByTestId('patients-add');
    expect(add.getAttribute('href')).toBe('/patients/new');
  });

  it('lists the patients with their gender, each linking to its General tab', async () => {
    respondWith(1);
    renderPage();

    await waitFor(() => expect(bodyRows()).toHaveLength(1));
    const [row] = bodyRows();
    expect(row.textContent).toContain('Lovelace Ada');
    expect(row.textContent).toContain('+380 44 123 4567');
    await waitFor(() => expect(row.textContent).toContain('Female'));
    const edit = within(row).getByTestId('patient-edit');
    expect(edit.getAttribute('href')).toBe('/patients/p1/general');
  });

  it('shows the date of birth as the calendar day it is', async () => {
    respondWith(1);
    renderPage();

    await waitFor(() => expect(bodyRows()).toHaveLength(1));
    // `new Date('1990-05-17')` is UTC midnight: west of UTC it reads May 16.
    expect(bodyRows()[0].textContent).toContain('May 17, 1990');
  });

  it('shows cards instead of the table on a small screen', async () => {
    setScreen('mobile');
    stubResizeObserver();
    respondWith(1);
    renderPage();

    const [card] = await screen.findAllByTestId('patient-card');
    expect(card.textContent).toContain('Lovelace Ada');
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('shows the empty state when nothing matches', async () => {
    respondWith(0);
    renderPage();

    expect(await screen.findByTestId('list-result-empty')).toBeTruthy();
  });

  it('offers a retry instead of the empty state when the list fails', async () => {
    const user = setupUser();
    respondWith(1, { listStatus: 500 });
    renderPage();

    await screen.findByTestId('list-result-error');
    expect(screen.queryByTestId('list-result-empty')).toBeNull();
    respondWith(1);
    await user.click(screen.getByTestId('list-result-retry'));

    await waitFor(() => expect(bodyRows()).toHaveLength(1));
  });

  it('reloads the list with the same query from Refresh', async () => {
    const user = setupUser();
    respondWith(30);
    renderPage('/patients?p=2');
    await waitFor(() => expect(bodyRows()).toHaveLength(1));
    const before = patientsQueries().length;

    const refresh = screen.getByTestId<HTMLButtonElement>('patients-refresh');
    await waitFor(() => expect(refresh.disabled).toBe(false));
    await user.click(refresh);

    await waitFor(() => expect(patientsQueries()).toHaveLength(before + 1));
    expect(lastQuery()).toMatchObject({ offset: '10' });
  });

  it('requests the page and page size from the URL', async () => {
    respondWith(100);
    renderPage('/patients?p=2&t=25');

    await waitFor(() =>
      expect(lastQuery()).toMatchObject({ limit: '25', offset: '25' }),
    );
  });

  it('searches from the filter and starts on the first page', async () => {
    const user = userEvent.setup();
    respondWith(200);
    renderPage('/patients?p=2');
    await waitFor(() => expect(lastQuery()).toMatchObject({ offset: '10' }));

    const search = within(screen.getByTestId('patients-search')).getByRole(
      'textbox',
    );
    await user.type(search, 'ada{Enter}');

    await waitFor(() =>
      expect(lastQuery()).toMatchObject({ search: 'ada', offset: '0' }),
    );
  });

  it('filters by the picked gender and starts on the first page', async () => {
    const user = setupUser();
    respondWith(200);
    renderPage('/patients?p=2');
    await waitFor(() => expect(lastQuery()).toMatchObject({ offset: '10' }));

    await user.click(
      within(screen.getByTestId('patients-gender')).getByRole('combobox'),
    );
    await user.click(await screen.findByRole('option', { name: 'Female' }));

    await waitFor(() =>
      expect(lastQuery()).toMatchObject({ genderId: FEMALE_ID, offset: '0' }),
    );
  });

  it('reads the gender filter from the URL', async () => {
    respondWith(1);
    renderPage(`/patients?g=${FEMALE_ID}`);

    await waitFor(() =>
      expect(lastQuery()).toMatchObject({ genderId: FEMALE_ID }),
    );
  });

  it('sorts by a clicked column header', async () => {
    const user = setupUser();
    respondWith(1);
    renderPage();
    await waitFor(() => expect(bodyRows()).toHaveLength(1));
    expect(lastQuery()).not.toHaveProperty('orderBy');

    const header = columnHeader(
      'dateOfBirth',
      screen.getByTestId('patients-table'),
    );
    await user.click(within(header).getByRole('button'));

    await waitFor(() =>
      expect(lastQuery()).toMatchObject({
        orderBy: 'dateOfBirth',
        order: 'asc',
      }),
    );
  });

  it('requests the next page from the pager', async () => {
    const user = setupUser();
    respondWith(30);
    renderPage();
    await waitFor(() => expect(lastQuery()).toMatchObject({ offset: '0' }));

    await user.click(pageButton(2));

    await waitFor(() => expect(lastQuery()).toMatchObject({ offset: '10' }));
  });

  it('deletes on agree, refreshes the list and confirms', async () => {
    const user = setupUser();
    respondWith(1);
    renderPage();

    const deleteButton = () =>
      within(bodyRows()[0]).getByTestId<HTMLButtonElement>('patient-delete');
    // Enabled once the current user has loaded.
    await waitFor(() => expect(deleteButton().disabled).toBe(false));
    await user.click(deleteButton());
    await screen.findByTestId('confirm-dialog');
    await user.click(screen.getByTestId('confirm-dialog-agree'));

    expect(await screen.findByText('patient-deleted')).toBeTruthy();
    const [[input]] = deleteRequests();
    expect(urlOf(input).pathname).toBe('/api/patients/p1');
    expect(await screen.findByTestId('list-result-empty')).toBeTruthy();
  });
});
