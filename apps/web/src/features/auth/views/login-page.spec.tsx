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

vi.mock('../api/auth', () => ({
  useLoginMutation,
}));

vi.mock('@/shared/session', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/session')>()),
  useLazyCurrentUserQuery,
}));

function renderLogin() {
  return renderWithProviders(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<h1>Home</h1>} />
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

    await user.click(screen.getByRole('button', { name: 'login-submit' }));

    expect(screen.getAllByText('rule-required')).toHaveLength(2);
    expect(performLogin).not.toHaveBeenCalled();
  });

  it('shows an email message and does not submit a malformed address', async () => {
    const user = userEvent.setup();
    renderLogin();

    await fillCredentials(user, 'not-an-email');
    await user.click(screen.getByRole('button', { name: 'login-submit' }));

    expect(screen.getByText('rule-email')).toBeTruthy();
    expect(performLogin).not.toHaveBeenCalled();
  });

  it('shows the credentials error and stays on the login page', async () => {
    const user = userEvent.setup();
    performLogin.mockResolvedValue({ error: { code: 401, data: undefined } });
    renderLogin();

    await fillCredentials(user);
    await user.click(screen.getByRole('button', { name: 'login-submit' }));

    expect(await screen.findByText('login-invalid-credentials')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Home' })).toBeNull();
    expect(readAccessToken()).toBeUndefined();
  });

  it('shows the rate-limit error', async () => {
    const user = userEvent.setup();
    performLogin.mockResolvedValue({ error: { code: 429, data: undefined } });
    renderLogin();

    await fillCredentials(user);
    await user.click(screen.getByRole('button', { name: 'login-submit' }));

    expect(await screen.findByText('login-too-many-requests')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Home' })).toBeNull();
  });

  it('shows a generic error for any other login failure', async () => {
    const user = userEvent.setup();
    performLogin.mockResolvedValue({ error: { code: 500, data: undefined } });
    renderLogin();

    await fillCredentials(user);
    await user.click(screen.getByRole('button', { name: 'login-submit' }));

    expect(await screen.findByText('login-failed')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Home' })).toBeNull();
  });

  it('shows a generic error when the current user cannot be loaded', async () => {
    const user = userEvent.setup();
    performLogin.mockResolvedValue({ data: { accessToken: 'token-1' } });
    performCurrentUser.mockResolvedValue({
      error: { code: 500, data: undefined },
    });
    renderLogin();

    await fillCredentials(user);
    await user.click(screen.getByRole('button', { name: 'login-submit' }));

    expect(await screen.findByText('login-failed')).toBeTruthy();
    expect(performCurrentUser).toHaveBeenCalledOnce();
    expect(screen.queryByRole('heading', { name: 'Home' })).toBeNull();
  });

  it('stores the access token and opens home after a successful login', async () => {
    const user = userEvent.setup();
    performLogin.mockResolvedValue({ data: { accessToken: 'token-1' } });
    performCurrentUser.mockResolvedValue({
      data: { id: 'user-1', email: 'ada@example.com' },
    });
    renderLogin();

    await fillCredentials(user);
    await user.click(screen.getByRole('button', { name: 'login-submit' }));

    expect(await screen.findByRole('heading', { name: 'Home' })).toBeTruthy();
    expect(readAccessToken()).toBe('token-1');
    expect(performCurrentUser).toHaveBeenCalledOnce();
  });

  it('marks the submit button busy while login is in flight', async () => {
    const user = userEvent.setup();
    performLogin.mockReturnValue(new Promise(() => undefined));
    renderLogin();

    await fillCredentials(user);
    await user.click(screen.getByRole('button', { name: 'login-submit' }));

    expect(
      (
        screen.getByRole('button', {
          name: 'login-submit',
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
  });

  it('links to the forgot-password page', () => {
    renderLogin();

    expect(
      screen
        .getByRole('link', { name: 'login-forgot-password' })
        .getAttribute('href'),
    ).toBe('/forgot-password');
  });
});
