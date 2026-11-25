import { screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { store } from '@/app/store';
import { baseApi, clearAccessToken } from '@/shared/api';
import { HeaderSlotOutlet } from '@/shared/components/header-slot';
import { renderWithProviders } from '@/test/render';
import { setupUser } from '@/test/user';
import { ProfileLayout } from './profile-layout';
import { ProfileSecurityTab } from './profile-security-tab';

const { fetchMock } = vi.hoisted(() => {
  const fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock };
});

interface ChangePasswordAnswer {
  status: number;
  code?: string;
}

/** The answer to POST /api/auth/change-password. */
function respond(answer: ChangePasswordAnswer = { status: 204 }) {
  fetchMock.mockImplementation(async () => {
    const isSuccess = answer.status === 204;
    if (isSuccess) return new Response(null, { status: 204 });

    const body = { statusCode: answer.status, code: answer.code, message: 'x' };
    return new Response(JSON.stringify(body), {
      status: answer.status,
      headers: { 'content-type': 'application/json' },
    });
  });
}

const postRequests = () =>
  fetchMock.mock.calls
    .map(([input]) => input as Request)
    .filter((request) => request.method === 'POST');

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
        children: [{ path: 'security', element: <ProfileSecurityTab /> }],
      },
    ],
    { initialEntries: ['/profile/security'] },
  );
  openRouters.push(router);
  renderWithProviders(<RouterProvider router={router} />);
}

// Password inputs have no textbox role.
const passwordInput = (testId: string) =>
  screen.getByTestId(testId).querySelector('input') as HTMLInputElement;

interface PasswordForm {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const validForm: PasswordForm = {
  currentPassword: 'old-secret',
  newPassword: 'new-secret',
  confirmPassword: 'new-secret',
};

async function fillAndSubmit(values: PasswordForm) {
  const user = setupUser();
  await screen.findByTestId('profile-security-form');
  await user.type(
    passwordInput('profile-current-password'),
    values.currentPassword,
  );
  await user.type(passwordInput('profile-new-password'), values.newPassword);
  await user.type(
    passwordInput('profile-confirm-password'),
    values.confirmPassword,
  );
  await user.click(screen.getByTestId('profile-password-submit'));
}

describe('ProfileSecurityTab', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    clearAccessToken();
    store.dispatch(baseApi.util.resetApiState());
  });

  afterEach(() => {
    openRouters.splice(0).forEach((router) => router.dispose());
  });

  it('shows the selected Security tab', async () => {
    respond();
    renderPage();

    await screen.findByTestId('profile-security-form');
    const securityTab = screen.getByTestId('profile-tab-security');
    expect(securityTab.getAttribute('aria-selected')).toBe('true');
  });

  it('sends the current and the new password, then clears the form', async () => {
    respond();
    renderPage();

    await fillAndSubmit(validForm);

    await waitFor(() => expect(postRequests()).toHaveLength(1));
    const request = postRequests()[0];
    expect(new URL(request.url).pathname).toBe('/api/auth/change-password');
    await expect(request.json()).resolves.toEqual({
      currentPassword: 'old-secret',
      newPassword: 'new-secret',
    });
    expect(await screen.findByText('profile-password-changed')).toBeTruthy();
    expect(passwordInput('profile-current-password').value).toBe('');
    expect(passwordInput('profile-new-password').value).toBe('');
    expect(passwordInput('profile-confirm-password').value).toBe('');
  });

  it('does not send a repeat that does not match', async () => {
    respond();
    renderPage();

    await fillAndSubmit({ ...validForm, confirmPassword: 'other-secret' });

    expect(await screen.findByText('password-mismatch')).toBeTruthy();
    expect(postRequests()).toHaveLength(0);
  });

  it.each([
    ['INVALID_CURRENT_PASSWORD', 'profile-current-password-wrong'],
    ['PASSWORD_UNCHANGED', 'profile-password-unchanged'],
  ])('shows %s under its field and keeps the input', async (code, message) => {
    respond({ status: 400, code });
    renderPage();

    await fillAndSubmit(validForm);

    expect(await screen.findByText(message)).toBeTruthy();
    expect(passwordInput('profile-current-password').value).toBe('old-secret');
  });

  it('asks to wait after too many attempts', async () => {
    respond({ status: 429 });
    renderPage();

    await fillAndSubmit(validForm);

    expect(
      await screen.findByText('profile-password-too-many-requests'),
    ).toBeTruthy();
  });
});
