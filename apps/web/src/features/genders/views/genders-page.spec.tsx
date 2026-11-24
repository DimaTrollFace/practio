import { screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAccessToken } from '@/shared/api';
import { store } from '@/app/store';
import { HeaderSlotOutlet } from '@/shared/components/header-slot';
import { renderWithProviders } from '@/test/render';
import { setupUser } from '@/test/user';
import { gendersApi } from '../api/genders';
import type { Gender } from '../types/gender';
import { GendersPage } from './genders-page';

const { fetchMock } = vi.hoisted(() => {
  const fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock };
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

const female: Gender = { id: 'g1', title: 'Female' };
const male: Gender = { id: 'g2', title: 'Male' };

interface Answers {
  genders?: Gender[];
  /** Status of GET /api/genders and GET /api/genders/:id. */
  loadStatus?: number;
  /** Status of POST and PATCH /api/genders. */
  saveStatus?: number;
  /** Status of DELETE /api/genders/:id. */
  deleteStatus?: number;
}

// A small in-memory API, so a refetch after a change returns the new list.
function respond({
  genders = [female, male],
  loadStatus = 200,
  saveStatus = 200,
  deleteStatus = 204,
}: Answers = {}) {
  let stored = [...genders];

  fetchMock.mockImplementation(async (input) => {
    const request = input as Request;
    const { pathname } = new URL(request.url);
    const id = pathname.split('/')[3];

    switch (request.method) {
      case 'GET': {
        if (loadStatus !== 200) return jsonResponse(null, loadStatus);
        if (!id) return jsonResponse(stored);
        const found = stored.find((gender) => gender.id === id);
        return found ? jsonResponse(found) : jsonResponse(null, 404);
      }
      case 'POST': {
        if (saveStatus !== 200) return jsonResponse(null, saveStatus);
        const created = { id: 'new', ...(await request.clone().json()) };
        stored = [...stored, created];
        return jsonResponse(created, 201);
      }
      case 'PATCH': {
        if (saveStatus !== 200) return jsonResponse(null, saveStatus);
        const body = await request.clone().json();
        stored = stored.map((gender) =>
          gender.id === id ? { ...gender, ...body } : gender,
        );
        return jsonResponse(stored.find((gender) => gender.id === id));
      }
      case 'DELETE':
        if (deleteStatus !== 204) return jsonResponse(null, deleteStatus);
        stored = stored.filter((gender) => gender.id !== id);
        return new Response(null, { status: 204 });
      default:
        return jsonResponse(null, 405);
    }
  });
}

const requests = (method: string) =>
  fetchMock.mock.calls
    .map(([input]) => input as Request)
    .filter((request) => request.method === method);

const openRouters: ReturnType<typeof createMemoryRouter>[] = [];

function renderPage() {
  const router = createMemoryRouter(
    [
      {
        path: '/settings/genders',
        element: (
          <>
            <HeaderSlotOutlet />
            <GendersPage />
          </>
        ),
      },
    ],
    { initialEntries: ['/settings/genders'] },
  );
  openRouters.push(router);
  renderWithProviders(<RouterProvider router={router} />);
}

const table = () => screen.getByTestId('genders-table');

// Waits for the table too: after a retry it replaces the error state.
const rowOf = async (title: string) =>
  (
    await within(await screen.findByTestId('genders-table')).findByText(title)
  ).closest('tr') as HTMLElement;

const dialog = () => screen.getByTestId('gender-form-dialog');

const titleInput = () =>
  within(dialog()).getByRole('textbox') as HTMLInputElement;

const submitButton = () =>
  screen.getByTestId<HTMLButtonElement>('gender-form-submit');

describe('GendersPage', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    clearAccessToken();
    store.dispatch(gendersApi.util.resetApiState());
  });

  afterEach(() => {
    openRouters.splice(0).forEach((router) => router.dispose());
  });

  it('lists every gender in the order the API returns', async () => {
    respond();
    renderPage();

    await rowOf('Female');
    const titles = within(table())
      .getAllByRole('row')
      .slice(1)
      .map((row) => within(row).getAllByRole('cell')[0].textContent);
    expect(titles).toEqual(['Female', 'Male']);
    expect(screen.getByTestId('genders-title')).toBeTruthy();
  });

  it('shows the empty state when there are no genders', async () => {
    respond({ genders: [] });
    renderPage();

    expect(
      await within(table()).findByTestId('list-result-empty'),
    ).toBeTruthy();
  });

  it('offers a retry when the list fails to load', async () => {
    const user = setupUser();
    respond({ loadStatus: 500 });
    renderPage();

    await screen.findByTestId('list-result-error');
    respond();
    await user.click(screen.getByTestId('list-result-retry'));

    expect(await rowOf('Female')).toBeTruthy();
  });

  it('reloads the list from Refresh', async () => {
    const user = setupUser();
    respond();
    renderPage();
    await rowOf('Female');
    const before = requests('GET').length;

    const refresh = screen.getByTestId<HTMLButtonElement>('genders-refresh');
    await waitFor(() => expect(refresh.disabled).toBe(false));
    await user.click(refresh);

    await waitFor(() => expect(requests('GET')).toHaveLength(before + 1));
  });

  it('adds a gender from the dialog, trimming the title', async () => {
    const user = setupUser();
    respond();
    renderPage();
    await rowOf('Female');

    await user.click(screen.getByTestId('genders-add'));
    expect(within(dialog()).getByText('gender-create-title')).toBeTruthy();
    await user.type(titleInput(), '  Other ');
    await user.click(submitButton());

    expect(await screen.findByText('gender-created')).toBeTruthy();
    await waitFor(() =>
      expect(screen.queryByTestId('gender-form-dialog')).toBeNull(),
    );
    expect(await requests('POST')[0].clone().json()).toEqual({
      title: 'Other',
    });
    expect(await rowOf('Other')).toBeTruthy();
  });

  it('sends nothing for an empty title', async () => {
    const user = setupUser();
    respond();
    renderPage();
    await rowOf('Female');

    await user.click(screen.getByTestId('genders-add'));
    await user.click(submitButton());

    await waitFor(() =>
      expect(titleInput().getAttribute('aria-invalid')).toBe('true'),
    );
    expect(requests('POST')).toHaveLength(0);
  });

  it('shows a taken title on the field and keeps the dialog open', async () => {
    const user = setupUser();
    respond({ saveStatus: 409 });
    renderPage();
    await rowOf('Female');

    await user.click(screen.getByTestId('genders-add'));
    await user.type(titleInput(), 'Female');
    await user.click(submitButton());

    expect(
      await within(dialog()).findByText('gender-title-taken'),
    ).toBeTruthy();
  });

  it('toasts any other save failure and keeps the dialog open', async () => {
    const user = setupUser();
    respond({ saveStatus: 500 });
    renderPage();
    await rowOf('Female');

    await user.click(screen.getByTestId('genders-add'));
    await user.type(titleInput(), 'Other');
    await user.click(submitButton());

    expect(await screen.findByText('gender-save-failed')).toBeTruthy();
    expect(dialog()).toBeTruthy();
  });

  it('closes on Cancel without sending anything', async () => {
    const user = setupUser();
    respond();
    renderPage();
    await rowOf('Female');

    await user.click(screen.getByTestId('genders-add'));
    await user.type(titleInput(), 'Other');
    await user.click(screen.getByTestId('gender-form-cancel'));

    await waitFor(() =>
      expect(screen.queryByTestId('gender-form-dialog')).toBeNull(),
    );
    expect(requests('POST')).toHaveLength(0);
  });

  it('edits a gender: the dialog starts with its title and saves the change', async () => {
    const user = setupUser();
    respond();
    renderPage();

    await user.click(within(await rowOf('Male')).getByTestId('gender-edit'));
    expect(within(dialog()).getByText('gender-edit-title')).toBeTruthy();
    // The dialog loads the gender by id.
    await waitFor(() => expect(titleInput().value).toBe('Male'));
    // Nothing changed yet, so there is nothing to save.
    expect(submitButton().disabled).toBe(true);

    await user.clear(titleInput());
    await user.type(titleInput(), 'Man');
    await user.click(submitButton());

    expect(await screen.findByText('gender-updated')).toBeTruthy();
    const [patch] = requests('PATCH');
    expect(new URL(patch.url).pathname).toBe('/api/genders/g2');
    expect(await patch.clone().json()).toEqual({ title: 'Man' });
    expect(await rowOf('Man')).toBeTruthy();
  });

  it('deletes a gender after confirmation', async () => {
    const user = setupUser();
    respond();
    renderPage();

    await user.click(within(await rowOf('Male')).getByTestId('gender-delete'));
    await user.click(screen.getByTestId('confirm-dialog-agree'));

    expect(await screen.findByText('gender-deleted')).toBeTruthy();
    expect(new URL(requests('DELETE')[0].url).pathname).toBe('/api/genders/g2');
    await waitFor(() => expect(within(table()).queryByText('Male')).toBeNull());
  });

  it('deletes a gender from its edit dialog and closes the dialog', async () => {
    const user = setupUser();
    respond();
    renderPage();

    await user.click(within(await rowOf('Male')).getByTestId('gender-edit'));
    await user.click(await within(dialog()).findByTestId('gender-form-delete'));
    await user.click(screen.getByTestId('confirm-dialog-agree'));

    expect(await screen.findByText('gender-deleted')).toBeTruthy();
    expect(new URL(requests('DELETE')[0].url).pathname).toBe('/api/genders/g2');
    await waitFor(() =>
      expect(screen.queryByTestId('gender-form-dialog')).toBeNull(),
    );
    await waitFor(() => expect(within(table()).queryByText('Male')).toBeNull());
  });

  it('keeps the edit dialog open when the delete is refused', async () => {
    const user = setupUser();
    respond({ deleteStatus: 409 });
    renderPage();

    await user.click(within(await rowOf('Male')).getByTestId('gender-edit'));
    await user.click(await within(dialog()).findByTestId('gender-form-delete'));
    await user.click(screen.getByTestId('confirm-dialog-agree'));

    expect(await screen.findByText('gender-delete-in-use')).toBeTruthy();
    expect(dialog()).toBeTruthy();
  });

  it('offers no delete when adding a gender', async () => {
    const user = setupUser();
    respond();
    renderPage();
    await rowOf('Female');

    await user.click(screen.getByTestId('genders-add'));

    expect(within(dialog()).queryByTestId('gender-form-delete')).toBeNull();
  });

  it.each([
    ['a gender assigned to patients (409)', 409, 'gender-delete-in-use'],
    ['a server error', 500, 'gender-delete-failed'],
  ] as const)(
    'explains %s and keeps the row',
    async (_label, status, message) => {
      const user = setupUser();
      respond({ deleteStatus: status });
      renderPage();

      await user.click(
        within(await rowOf('Male')).getByTestId('gender-delete'),
      );
      await user.click(screen.getByTestId('confirm-dialog-agree'));

      expect(await screen.findByText(message)).toBeTruthy();
      expect(within(table()).getByText('Male')).toBeTruthy();
    },
  );
});
