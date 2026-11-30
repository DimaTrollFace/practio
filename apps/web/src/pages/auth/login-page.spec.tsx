import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { clearAccessToken, readAccessToken } from '@/shared/api';
import { renderWithProviders } from '@/test/render';
import { LoginPage } from './login-page';

const {
  performLogin,
  performCurrentUser,
  useLoginMutation,
  useLazyCurrentUserQuery,
} = vi.hoisted(() => ({
  performLogin: vi.fn(),
  performCurrentUser: vi.fn(),
  useLoginMutation: vi.fn(),
  useLazyCurrentUserQuery: vi.fn(),
}));

// The forms take their mutations from here, not from the feature's index.
vi.mock('@/features/auth/api/auth-api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useLoginMutation,
}));

vi.mock('@/entities/session', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/entities/session')>()),
  useLazyCurrentUserQuery,
}));

function renderLogin() {
  return renderWithProviders(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<h1 data-testid="home-page" />} />
      </Routes>
    </MemoryRouter>,
  );
}

function inputNamed(name: string): HTMLInputElement {
  const input = document.querySelector(`input[name="${name}"]`);
  if (!(input instanceof HTMLInputElement)) {
    throw new Error(`Missing input ${name}`);
  }

  return input;
}

async function fillCredentials(
  user: ReturnType<typeof userEvent.setup>,
  email = 'ada@example.com',
  password = 'secret',
) {
  await user.type(inputNamed('email'), email);
  await user.type(inputNamed('password'), password);
}

describe('LoginPage', () => {
  beforeEach(() => {
    performLogin.mockReset();
    performCurrentUser.mockReset();
    clearAccessToken();
    useLoginMutation.mockReturnValue([performLogin]);
    useLazyCurrentUserQuery.mockReturnValue([performCurrentUser]);
  });

  it('shows required messages and does not submit an empty form', async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.click(screen.getByTestId('login-submit'));

    expect(screen.getAllByText('rule-required')).toHaveLength(2);
    expect(performLogin).not.toHaveBeenCalled();
  });

  it('shows the credentials error and stays on the login page', async () => {
    const user = userEvent.setup();
    performLogin.mockResolvedValue({ error: { code: 401, data: undefined } });
    renderLogin();

    await fillCredentials(user);
    await user.click(screen.getByTestId('login-submit'));

    expect(await screen.findByText('login-invalid-credentials')).toBeTruthy();
    expect(screen.queryByTestId('home-page')).toBeNull();
    expect(readAccessToken()).toBeUndefined();
  });

  it('shows the rate-limit error', async () => {
    const user = userEvent.setup();
    performLogin.mockResolvedValue({ error: { code: 429, data: undefined } });
    renderLogin();

    await fillCredentials(user);
    await user.click(screen.getByTestId('login-submit'));

    expect(await screen.findByText('login-too-many-requests')).toBeTruthy();
    expect(screen.queryByTestId('home-page')).toBeNull();
  });

  it('shows a generic error for any other login failure', async () => {
    const user = userEvent.setup();
    performLogin.mockResolvedValue({ error: { code: 500, data: undefined } });
    renderLogin();

    await fillCredentials(user);
    await user.click(screen.getByTestId('login-submit'));

    expect(await screen.findByText('login-failed')).toBeTruthy();
    expect(screen.queryByTestId('home-page')).toBeNull();
  });

  // The credentials were accepted, so a /me failure right after login is a
  // generic failure, never "invalid credentials" or "too many attempts".
  it.each([401, 429, 500])(
    'reports a %i loading the current user as a generic failure',
    async (code) => {
      const user = userEvent.setup();
      performLogin.mockResolvedValue({ data: { accessToken: 'token-1' } });
      performCurrentUser.mockResolvedValue({
        error: { code, data: undefined },
      });
      renderLogin();

      await fillCredentials(user);
      await user.click(screen.getByTestId('login-submit'));

      expect(await screen.findByText('login-failed')).toBeTruthy();
      expect(screen.queryByText('login-invalid-credentials')).toBeNull();
      expect(screen.queryByText('login-too-many-requests')).toBeNull();
      expect(performCurrentUser).toHaveBeenCalledOnce();
      expect(screen.queryByTestId('home-page')).toBeNull();
    },
  );

  it('stores the access token and opens home after a successful login', async () => {
    const user = userEvent.setup();
    performLogin.mockResolvedValue({ data: { accessToken: 'token-1' } });
    performCurrentUser.mockResolvedValue({
      data: { id: 'user-1', email: 'ada@example.com' },
    });
    renderLogin();

    await fillCredentials(user);
    await user.click(screen.getByTestId('login-submit'));

    expect(await screen.findByTestId('home-page')).toBeTruthy();
    expect(readAccessToken()).toBe('token-1');
    expect(performCurrentUser).toHaveBeenCalledOnce();
  });
});
