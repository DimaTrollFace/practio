import { screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CurrentUser } from '@/entities/session';
import { store } from '@/app/store';
import { baseApi, clearAccessToken } from '@/shared/api';
import { HeaderSlotOutlet } from '@/shared/components/header-slot';
import { renderWithProviders } from '@/test/render';
import { loadCurrentUser } from '@/test/session';
import { setupUser } from '@/test/user';
import { ProfileGeneralTab } from './profile-general-tab';
import { ProfileLayout } from './profile-layout';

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

const doctor: CurrentUser = {
  id: 'me',
  email: 'ada@example.com',
  firstName: 'Ada',
  lastName: 'Lovelace',
  role: 'doctor',
};

const admin: CurrentUser = { ...doctor, role: 'admin' };

interface Answers {
  currentUser?: CurrentUser;
  /** Status of PATCH /api/users/me. */
  saveStatus?: number;
  /** `code` in the error body of a failed save. */
  saveCode?: string;
}

function respond({
  currentUser = doctor,
  saveStatus = 200,
  saveCode,
}: Answers = {}) {
  // The stored user, so a refetch after a save returns the saved values.
  let stored = currentUser;

  fetchMock.mockImplementation(async (input) => {
    const request = input as Request;
    const { pathname } = new URL(request.url);

    if (pathname === '/api/auth/me') return jsonResponse(stored);
    if (pathname !== '/api/users/me') return jsonResponse(null, 404);
    if (saveStatus !== 200) {
      const body = { statusCode: saveStatus, code: saveCode };
      return jsonResponse(body, saveStatus);
    }

    const changes = await request.clone().json();
    stored = { ...stored, ...changes };
    return jsonResponse({ ...stored, createdAt: '2026-01-02T03:04:05.000Z' });
  });
}

const patchRequests = () =>
  fetchMock.mock.calls
    .map(([input]) => input as Request)
    .filter((request) => request.method === 'PATCH');

const openRouters: ReturnType<typeof createMemoryRouter>[] = [];

function renderPage() {
  const router = createMemoryRouter(
    [
      {
        path: '/profile',
        element: (
          <>
            <HeaderSlotOutlet />
            <ProfileLayout />
          </>
        ),
        children: [{ path: 'general', element: <ProfileGeneralTab /> }],
      },
    ],
    { initialEntries: ['/profile/general'] },
  );
  openRouters.push(router);
  renderWithProviders(<RouterProvider router={router} />);
}

const textbox = (testId: string) =>
  within(screen.getByTestId(testId)).getByRole('textbox') as HTMLInputElement;

// An Autocomplete: its input is a combobox, not a textbox.
const combobox = (testId: string) =>
  within(screen.getByTestId(testId)).getByRole('combobox') as HTMLInputElement;

const form = () => screen.findByTestId('profile-general-form');

const button = (testId: string) =>
  screen.getByTestId<HTMLButtonElement>(testId);

describe('ProfileGeneralTab', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    clearAccessToken();
    store.dispatch(baseApi.util.resetApiState());
  });

  afterEach(() => {
    openRouters.splice(0).forEach((router) => router.dispose());
  });

  it('shows the title, the selected General tab and the current user', async () => {
    respond();
    await loadCurrentUser();
    renderPage();

    await form();
    expect(screen.getByTestId('profile-title')).toBeTruthy();
    const generalTab = screen.getByTestId('profile-tab-general');
    expect(generalTab.getAttribute('aria-selected')).toBe('true');
    expect(textbox('profile-first-name').value).toBe('Ada');
    expect(textbox('profile-last-name').value).toBe('Lovelace');
    expect(textbox('profile-email').value).toBe('ada@example.com');
    // Tests run in cimode, so the option label is its translation key.
    expect(combobox('profile-role').value).toBe('role-doctor');
  });

  it('lets a doctor save their name but not change their role', async () => {
    const user = setupUser();
    respond();
    await loadCurrentUser();
    renderPage();
    await form();

    expect(combobox('profile-role').disabled).toBe(true);
    await user.clear(textbox('profile-first-name'));
    await user.type(textbox('profile-first-name'), ' Augusta ');
    await user.click(button('profile-submit'));

    await waitFor(() => expect(patchRequests()).toHaveLength(1));
    await expect(patchRequests()[0].json()).resolves.toEqual({
      firstName: 'Augusta',
      lastName: 'Lovelace',
      email: 'ada@example.com',
      role: 'doctor',
    });
    // Saved, so there is nothing left to cancel.
    await waitFor(() => expect(button('profile-cancel').disabled).toBe(true));
  });

  it('lets an admin change their role', async () => {
    const user = setupUser();
    respond({ currentUser: admin });
    await loadCurrentUser();
    renderPage();
    await form();

    expect(combobox('profile-role').disabled).toBe(false);
    await user.click(combobox('profile-role'));
    await user.click(screen.getByRole('option', { name: 'role-nurse' }));
    await user.click(button('profile-submit'));

    await waitFor(() => expect(patchRequests()).toHaveLength(1));
    await expect(patchRequests()[0].json()).resolves.toMatchObject({
      role: 'nurse',
    });
  });

  it('shows a taken email under the email field', async () => {
    const user = setupUser();
    respond({ saveStatus: 409, saveCode: 'user-email-taken' });
    await loadCurrentUser();
    renderPage();
    await form();

    await user.clear(textbox('profile-email'));
    await user.type(textbox('profile-email'), 'grace@example.com');
    await user.click(button('profile-submit'));

    expect(await screen.findByText('profile-email-taken')).toBeTruthy();
    expect(button('profile-cancel').disabled).toBe(false);
  });

  it('tells the last admin they cannot step down', async () => {
    const user = setupUser();
    respond({
      currentUser: admin,
      saveStatus: 409,
      saveCode: 'user-last-admin',
    });
    await loadCurrentUser();
    renderPage();
    await form();

    await user.click(combobox('profile-role'));
    await user.click(screen.getByRole('option', { name: 'role-doctor' }));
    await user.click(button('profile-submit'));

    expect(await screen.findByText('profile-last-admin')).toBeTruthy();
    expect(screen.queryByText('profile-email-taken')).toBeNull();
  });

  it('drops the edits on Cancel', async () => {
    const user = setupUser();
    respond();
    await loadCurrentUser();
    renderPage();
    await form();
    expect(button('profile-cancel').disabled).toBe(true);

    await user.type(textbox('profile-last-name'), ' King');
    await user.click(button('profile-cancel'));

    expect(textbox('profile-last-name').value).toBe('Lovelace');
    expect(button('profile-cancel').disabled).toBe(true);
  });
});
