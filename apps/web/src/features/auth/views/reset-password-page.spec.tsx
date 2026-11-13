import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { renderWithProviders } from '../../../test/render';
import { ResetPasswordPage } from './reset-password-page';

const { performResetPassword, useResetPasswordMutation } = vi.hoisted(() => ({
  performResetPassword: vi.fn(),
  useResetPasswordMutation: vi.fn(),
}));

vi.mock('../api/session', () => ({
  useResetPasswordMutation,
}));

function renderResetPassword(entry = '/reset-password?token=reset-token') {
  return renderWithProviders(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/login" element={<h1>Sign in</h1>} />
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

function submitButton() {
  return screen.getByTestId('reset-password-submit') as HTMLButtonElement;
}

async function fillPasswords(
  user: ReturnType<typeof userEvent.setup>,
  password = 'new-secret',
  confirmPassword = password,
) {
  await user.type(inputNamed('password'), password);
  await user.type(inputNamed('confirmPassword'), confirmPassword);
}

describe('ResetPasswordPage', () => {
  beforeEach(() => {
    performResetPassword.mockReset();
    useResetPasswordMutation.mockReturnValue([performResetPassword]);
  });

  it('shows required messages and does not submit an empty form', async () => {
    const user = userEvent.setup();
    renderResetPassword();

    await user.click(submitButton());

    expect(screen.getAllByText('rule-required')).toHaveLength(2);
    expect(performResetPassword).not.toHaveBeenCalled();
  });

  it('shows a length message and does not submit a short password', async () => {
    const user = userEvent.setup();
    renderResetPassword();

    await fillPasswords(user, 'short');
    await user.click(submitButton());

    expect(screen.getByText('reset-password-min-length')).toBeTruthy();
    expect(performResetPassword).not.toHaveBeenCalled();
  });

  it('shows a length message and does not submit a password over 72 characters', async () => {
    const user = userEvent.setup();
    renderResetPassword();

    const password = 'a'.repeat(73);
    await fillPasswords(user, password);
    await user.click(submitButton());

    expect(screen.getByText('reset-password-max-length')).toBeTruthy();
    expect(performResetPassword).not.toHaveBeenCalled();
  });

  it('shows a mismatch message and does not submit different passwords', async () => {
    const user = userEvent.setup();
    renderResetPassword();

    await fillPasswords(user, 'new-secret', 'other-secret');
    await user.click(submitButton());

    expect(screen.getByText('reset-password-mismatch')).toBeTruthy();
    expect(performResetPassword).not.toHaveBeenCalled();
  });

  it('shows an invalid-link error when the token is missing', async () => {
    const user = userEvent.setup();
    renderResetPassword('/reset-password');

    await fillPasswords(user);
    await user.click(submitButton());

    expect(
      await screen.findByText('reset-password-invalid-token'),
    ).toBeTruthy();
    expect(performResetPassword).not.toHaveBeenCalled();
    expect(screen.queryByRole('heading', { name: 'Sign in' })).toBeNull();
  });

  it('shows the unchanged-password error', async () => {
    const user = userEvent.setup();
    performResetPassword.mockResolvedValue({
      error: {
        code: 400,
        data: {
          statusCode: 400,
          code: 'PASSWORD_UNCHANGED',
          message: 'Choose a different password.',
        },
      },
    });
    renderResetPassword();

    await fillPasswords(user);
    await user.click(submitButton());

    expect(await screen.findByText('reset-password-unchanged')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Sign in' })).toBeNull();
  });

  it('relies on the error code, not the server message', async () => {
    const user = userEvent.setup();
    performResetPassword.mockResolvedValue({
      error: {
        code: 400,
        data: {
          statusCode: 400,
          code: 'PASSWORD_UNCHANGED',
          message: 'Your new password must differ from the current one.',
        },
      },
    });
    renderResetPassword();

    await fillPasswords(user);
    await user.click(submitButton());

    expect(await screen.findByText('reset-password-unchanged')).toBeTruthy();
  });

  it('shows an invalid-link error for any other rejected reset', async () => {
    const user = userEvent.setup();
    performResetPassword.mockResolvedValue({
      error: {
        code: 400,
        data: {
          statusCode: 400,
          code: 'INVALID_PASSWORD_RESET_TOKEN',
          message: 'Invalid or expired reset token.',
        },
      },
    });
    renderResetPassword();

    await fillPasswords(user);
    await user.click(submitButton());

    expect(
      await screen.findByText('reset-password-invalid-token'),
    ).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Sign in' })).toBeNull();
  });

  it('shows the rate-limit error', async () => {
    const user = userEvent.setup();
    performResetPassword.mockResolvedValue({
      error: { code: 429, data: undefined },
    });
    renderResetPassword();

    await fillPasswords(user);
    await user.click(submitButton());

    expect(
      await screen.findByText('reset-password-too-many-requests'),
    ).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Sign in' })).toBeNull();
  });

  it('shows a generic error for any other failure', async () => {
    const user = userEvent.setup();
    performResetPassword.mockResolvedValue({
      error: { code: 500, data: undefined },
    });
    renderResetPassword();

    await fillPasswords(user);
    await user.click(submitButton());

    expect(await screen.findByText('reset-password-failed')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Sign in' })).toBeNull();
  });

  it('opens the login page after the password is updated', async () => {
    const user = userEvent.setup();
    performResetPassword.mockResolvedValue({ data: null });
    renderResetPassword();

    await fillPasswords(user);
    await user.click(submitButton());

    expect(
      await screen.findByRole('heading', { name: 'Sign in' }),
    ).toBeTruthy();
    expect(screen.getByText('reset-password-success')).toBeTruthy();
    expect(performResetPassword).toHaveBeenCalledWith({
      token: 'reset-token',
      password: 'new-secret',
    });
  });

  it('marks the submit button busy while the request is in flight', async () => {
    const user = userEvent.setup();
    performResetPassword.mockReturnValue(new Promise(() => undefined));
    renderResetPassword();

    await fillPasswords(user);
    await user.click(submitButton());

    expect(submitButton().disabled).toBe(true);
  });

  it('links back to the login page', () => {
    renderResetPassword();

    expect(
      screen
        .getByRole('link', { name: 'reset-password-back' })
        .getAttribute('href'),
    ).toBe('/login');
  });
});
