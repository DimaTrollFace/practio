import { screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { baseApi, clearAccessToken } from '@/shared/api';
import type { CurrentUser } from '@/entities/session';
import { store } from '@/app/store';
import { HeaderSlotOutlet } from '@/shared/components/header-slot';
import { renderWithProviders } from '@/test/render';
import { setupUser } from '@/test/user';
import { PatientGeneralTab } from './patient-general-tab';
import { PatientLayout } from './patient-layout';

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
  id: 'p1',
  firstName: 'Ada',
  lastName: 'Lovelace',
  middleName: 'Augusta',
  dateOfBirth: '1990-05-17',
  genderId: null,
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

interface Answers {
  /** Status of GET /api/patients/p1. */
  loadStatus?: number;
  /** Status of PATCH /api/patients/p1. */
  saveStatus?: number;
  /** Body of a failed PATCH. */
  saveErrorBody?: unknown;
}

function respond({
  loadStatus = 200,
  saveStatus = 200,
  saveErrorBody = null,
}: Answers = {}) {
  // The stored patient, so a refetch after a save returns the saved values.
  let stored = ada;
  let isDeleted = false;

  fetchMock.mockImplementation(async (input) => {
    const request = input as Request;
    const { pathname } = new URL(request.url);

    if (pathname === '/api/auth/me') return jsonResponse(admin);
    if (pathname === '/api/genders') return jsonResponse([]);
    if (request.method === 'DELETE') {
      isDeleted = true;
      return new Response(null, { status: 204 });
    }
    if (isDeleted) return jsonResponse(null, 404);
    if (request.method === 'PATCH') {
      if (saveStatus !== 200) return jsonResponse(saveErrorBody, saveStatus);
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

const patientLoadsAfterDelete = () => {
  const requests = fetchMock.mock.calls.map(([input]) => input as Request);
  const deleteIndex = requests.findIndex(
    (request) => request.method === 'DELETE',
  );

  return requests
    .slice(deleteIndex + 1)
    .filter(
      (request) =>
        request.method === 'GET' &&
        new URL(request.url).pathname === '/api/patients/p1',
    );
};

const openRouters: ReturnType<typeof createMemoryRouter>[] = [];

// The list below the patient in history, as after clicking Edit.
function renderPage() {
  const router = createMemoryRouter(
    [
      { path: '/patients', element: <div data-testid="patients-list" /> },
      {
        path: '/patients/:id',
        element: (
          <>
            <HeaderSlotOutlet />
            <PatientLayout />
          </>
        ),
        children: [{ path: 'general', element: <PatientGeneralTab /> }],
      },
    ],
    {
      initialEntries: ['/patients?p=2', '/patients/p1/general'],
      initialIndex: 1,
    },
  );
  openRouters.push(router);
  renderWithProviders(<RouterProvider router={router} />);
  return router;
}

const textbox = (testId: string) =>
  within(screen.getByTestId(testId)).getByRole('textbox');

const submitButton = () =>
  screen.getByTestId<HTMLButtonElement>('patient-submit');

// Read-only until the current user's permissions load; in the app they are
// loaded before any private page renders.
const editableForm = () =>
  waitFor(() => expect(submitButton().disabled).toBe(false));

describe('PatientGeneralTab', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    clearAccessToken();
    store.dispatch(baseApi.util.resetApiState());
  });

  afterEach(() => {
    openRouters.splice(0).forEach((router) => router.dispose());
  });

  it("shows the patient's name and current details", async () => {
    respond();
    renderPage();

    await screen.findByTestId('patient-general-form');
    await waitFor(() =>
      expect(screen.getByTestId('patient-title').textContent).toBe(
        'Lovelace Ada Augusta',
      ),
    );
    expect((textbox('patient-first-name') as HTMLInputElement).value).toBe(
      'Ada',
    );
    expect((textbox('patient-phone') as HTMLInputElement).value).toBe(
      '+380 44 123 4567',
    );
    // The picker keeps its value in a hidden input, in the locale's format.
    const birth = screen
      .getByTestId('patient-date-of-birth')
      .querySelector<HTMLInputElement>('input');
    expect(birth?.value).toBe('05/17/1990');
  });

  it('saves the changes, clearing a blanked detail', async () => {
    const user = setupUser();
    respond();
    const router = renderPage();
    await screen.findByTestId('patient-general-form');
    await editableForm();

    await user.clear(textbox('patient-phone'));
    await user.click(submitButton());

    await waitFor(() => expect(patchRequests()).toHaveLength(1));
    const body = await patchRequests()[0].clone().json();
    expect(body).toMatchObject({ phone: null, middleName: 'Augusta' });
    expect(await screen.findByText('patient-saved')).toBeTruthy();

    // Clean again: leaving does not ask.
    await user.click(screen.getByTestId('patient-cancel'));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/patients'),
    );
    expect(screen.queryByTestId('unsaved-changes-dialog')).toBeNull();
  });

  it('keeps the changes when saving fails', async () => {
    const user = setupUser();
    respond({ saveStatus: 500 });
    renderPage();
    await screen.findByTestId('patient-general-form');
    await editableForm();

    await user.type(textbox('patient-first-name'), 'x');
    await user.click(submitButton());

    expect(await screen.findByText('patient-save-failed')).toBeTruthy();
    expect((textbox('patient-first-name') as HTMLInputElement).value).toBe(
      'Adax',
    );
  });

  it('shows a future date of birth the server refused under its field', async () => {
    const user = setupUser();
    respond({
      saveStatus: 400,
      saveErrorBody: { statusCode: 400, code: 'patient-date-of-birth-future' },
    });
    renderPage();
    await screen.findByTestId('patient-general-form');
    await editableForm();

    await user.type(textbox('patient-first-name'), 'x');
    await user.click(submitButton());

    expect(
      await screen.findByText('patient-date-of-birth-future'),
    ).toBeTruthy();
    expect(screen.queryByText('patient-save-failed')).toBeNull();
    expect((textbox('patient-first-name') as HTMLInputElement).value).toBe(
      'Adax',
    );
  });

  it('says so when the patient does not exist', async () => {
    respond({ loadStatus: 404 });
    renderPage();

    expect(await screen.findByTestId('patient-not-found')).toBeTruthy();
  });

  it('treats a malformed id as not found instead of offering a retry', async () => {
    respond({ loadStatus: 400 });
    renderPage();

    expect(await screen.findByTestId('patient-not-found')).toBeTruthy();
    expect(screen.queryByTestId('patient-retry')).toBeNull();
  });

  it('says so when the patient fails to load', async () => {
    respond({ loadStatus: 500 });
    renderPage();

    expect(await screen.findByTestId('patient-load-failed')).toBeTruthy();
  });

  it('deletes after confirming and leaves for the list without asking', async () => {
    const user = setupUser();
    respond();
    const router = renderPage();
    await screen.findByTestId('patient-general-form');
    await editableForm();

    await user.type(textbox('patient-first-name'), 'x');
    await user.click(screen.getByTestId('patient-delete'));
    await user.click(await screen.findByTestId('confirm-dialog-agree'));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/patients'),
    );
    expect(new URL(deleteRequests()[0].url).pathname).toBe('/api/patients/p1');
    expect(screen.queryByTestId('unsaved-changes-dialog')).toBeNull();
    // The deleted patient is not requested again.
    expect(patientLoadsAfterDelete()).toHaveLength(0);
  });
});
