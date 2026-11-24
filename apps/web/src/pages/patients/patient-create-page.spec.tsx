import { screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { baseApi, clearAccessToken } from '@/shared/api';
import { store } from '@/app/store';
import { HeaderSlotOutlet } from '@/shared/components/header-slot';
import { renderWithProviders } from '@/test/render';
import { setupUser } from '@/test/user';
import { PatientCreatePage } from './patient-create-page';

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

const created = {
  id: 'p9',
  firstName: 'Ada',
  lastName: 'Lovelace',
  middleName: null,
  dateOfBirth: null,
  genderId: FEMALE_ID,
  phone: null,
  email: null,
  address: null,
  notes: null,
  createdAt: '2026-11-18T10:00:00.000Z',
  updatedAt: '2026-11-18T10:00:00.000Z',
};

function checkIsCreateRequest(input: Parameters<typeof fetch>[0]): boolean {
  return (
    input instanceof Request &&
    input.method === 'POST' &&
    new URL(input.url).pathname === '/api/patients'
  );
}

// Answers the genders, and the create request with the given status and,
// when it fails, `errorBody`.
function respondToCreate(status: number, errorBody: unknown = null) {
  fetchMock.mockImplementation(async (input) => {
    if (!checkIsCreateRequest(input)) {
      return jsonResponse([{ id: FEMALE_ID, title: 'Female' }]);
    }
    return status === 201
      ? jsonResponse(created, 201)
      : jsonResponse(errorBody, status);
  });
}

const createRequests = () =>
  fetchMock.mock.calls.map(([input]) => input).filter(checkIsCreateRequest);

const openRouters: ReturnType<typeof createMemoryRouter>[] = [];

// The list sits below the new page in history, as after clicking Add.
function renderPage(listUrl = '/patients') {
  const router = createMemoryRouter(
    [
      { path: '/patients', element: <div data-testid="patients-list" /> },
      {
        path: '/patients/new',
        element: (
          <>
            <HeaderSlotOutlet />
            <PatientCreatePage />
          </>
        ),
      },
      {
        path: '/patients/:id/general',
        element: <div data-testid="patient-general" />,
      },
    ],
    { initialEntries: [listUrl, '/patients/new'], initialIndex: 1 },
  );
  openRouters.push(router);
  renderWithProviders(<RouterProvider router={router} />);
  return router;
}

const textbox = (testId: string) =>
  within(screen.getByTestId(testId)).getByRole('textbox');

async function fillNames(user: UserEvent) {
  await user.type(textbox('patient-first-name'), ' Ada ');
  await user.type(textbox('patient-last-name'), 'Lovelace');
}

describe('PatientCreatePage', () => {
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
  it('creates the patient and replaces the new page with its General tab', async () => {
    const user = setupUser();
    respondToCreate(201);
    const router = renderPage();

    await fillNames(user);
    await user.click(
      within(screen.getByTestId('patient-gender')).getByRole('combobox'),
    );
    await user.click(await screen.findByRole('option', { name: 'Female' }));
    await user.click(screen.getByTestId('patient-submit'));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/patients/p9/general'),
    );
    expect(router.state.historyAction).toBe('REPLACE');
    expect(screen.queryByTestId('unsaved-changes-dialog')).toBeNull();

    const [request] = createRequests();
    await expect((request as Request).json()).resolves.toEqual({
      firstName: 'Ada',
      lastName: 'Lovelace',
      middleName: null,
      dateOfBirth: null,
      genderId: FEMALE_ID,
      phone: null,
      email: null,
      address: null,
      notes: null,
    });
  }, 10_000);

  it('sends nothing while a required field is empty', async () => {
    const user = setupUser();
    respondToCreate(201);
    const router = renderPage();

    await user.click(screen.getByTestId('patient-submit'));

    await waitFor(() =>
      expect(textbox('patient-first-name').getAttribute('aria-invalid')).toBe(
        'true',
      ),
    );
    expect(textbox('patient-last-name').getAttribute('aria-invalid')).toBe(
      'true',
    );
    expect(createRequests()).toHaveLength(0);
    expect(router.state.location.pathname).toBe('/patients/new');
  });

  it('marks a phone with letters', async () => {
    const user = setupUser();
    respondToCreate(201);
    renderPage();

    await fillNames(user);
    await user.type(textbox('patient-phone'), 'call me');
    await user.click(screen.getByTestId('patient-submit'));

    await waitFor(() =>
      expect(textbox('patient-phone').getAttribute('aria-invalid')).toBe(
        'true',
      ),
    );
    expect(createRequests()).toHaveLength(0);
  });

  it('stays on the form when the server fails', async () => {
    const user = setupUser();
    respondToCreate(500);
    const router = renderPage();

    await fillNames(user);
    await user.click(screen.getByTestId('patient-submit'));

    await waitFor(() => expect(createRequests()).toHaveLength(1));
    await waitFor(() =>
      expect(
        screen.getByTestId('patient-submit').hasAttribute('disabled'),
      ).toBe(false),
    );
    expect(router.state.location.pathname).toBe('/patients/new');
  });

  it('marks the gender when the server no longer knows it', async () => {
    const user = setupUser();
    respondToCreate(400, { statusCode: 400, code: 'patient-gender-not-found' });
    const router = renderPage();

    await fillNames(user);
    const gender = within(screen.getByTestId('patient-gender')).getByRole(
      'combobox',
    );
    await user.click(gender);
    await user.click(await screen.findByRole('option', { name: 'Female' }));
    await user.click(screen.getByTestId('patient-submit'));

    expect(
      await within(screen.getByTestId('patient-gender')).findByText(
        'patient-gender-not-found',
      ),
    ).toBeTruthy();
    expect(gender.getAttribute('aria-invalid')).toBe('true');
    expect(screen.queryByText('patient-create-failed')).toBeNull();
    expect(createRequests()).toHaveLength(1);
    expect(router.state.location.pathname).toBe('/patients/new');
  });

  it('asks before leaving with unsaved changes', async () => {
    const user = setupUser();
    respondToCreate(201);
    const router = renderPage();

    await user.type(textbox('patient-first-name'), 'Ada');
    await user.click(screen.getByTestId('patient-cancel'));

    expect(await screen.findByTestId('unsaved-changes-dialog')).toBeTruthy();
    await user.click(screen.getByTestId('unsaved-changes-leave'));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/patients'),
    );
  });

  it('cancels back to the list with the filters it had', async () => {
    const user = setupUser();
    respondToCreate(201);
    const router = renderPage('/patients?search=ada&p=2');

    await user.click(screen.getByTestId('patient-cancel'));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/patients'),
    );
    expect(router.state.location.search).toBe('?search=ada&p=2');
  });
});
