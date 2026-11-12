import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { renderWithProviders } from '../../../test/render';
import { ForgotPasswordPage } from './forgot-password-page';

const { performForgotPassword, useForgotPasswordMutation } = vi.hoisted(() => ({
  performForgotPassword: vi.fn(),
  useForgotPasswordMutation: vi.fn(),
}));

vi.mock('../api/session', () => ({
  useForgotPasswordMutation,
}));

function renderForgotPassword() {
  return renderWithProviders(
    <MemoryRouter initialEntries={['/forgot-password']}>
      <Routes>
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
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
  return screen.getByTestId('forgot-password-submit') as HTMLButtonElement;
}

describe('ForgotPasswordPage', () => {
  beforeEach(() => {
    performForgotPassword.mockReset();
    useForgotPasswordMutation.mockReturnValue([performForgotPassword]);
  });

  it('shows a required message and does not submit an empty form', async () => {
    const user = userEvent.setup();
    renderForgotPassword();

    await user.click(submitButton());

    expect(screen.getByText('rule-required')).toBeTruthy();
    expect(performForgotPassword).not.toHaveBeenCalled();
  });

  it('shows an email message and does not submit a malformed address', async () => {
    const user = userEvent.setup();
    renderForgotPassword();

    await user.type(inputNamed('email'), 'not-an-email');
    await user.click(submitButton());

    expect(screen.getByText('rule-email')).toBeTruthy();
    expect(performForgotPassword).not.toHaveBeenCalled();
  });

  it('shows the rate-limit error and keeps the form ready to try again', async () => {
    const user = userEvent.setup();
    performForgotPassword.mockResolvedValue({
      error: { code: 429, data: undefined },
    });
    renderForgotPassword();

    await user.type(inputNamed('email'), 'ada@example.com');
    await user.click(submitButton());

    expect(
      await screen.findByText('forgot-password-too-many-requests'),
    ).toBeTruthy();
    expect(screen.queryByText('forgot-password-sent-title')).toBeNull();
  });

  it('shows a generic error for any other failure', async () => {
    const user = userEvent.setup();
    performForgotPassword.mockResolvedValue({
      error: { code: 500, data: undefined },
    });
    renderForgotPassword();

    await user.type(inputNamed('email'), 'ada@example.com');
    await user.click(submitButton());

    expect(await screen.findByText('forgot-password-failed')).toBeTruthy();
    expect(screen.queryByText('forgot-password-sent-title')).toBeNull();
  });

  it('confirms the reset link and offers to send it again', async () => {
    const user = userEvent.setup();
    performForgotPassword.mockResolvedValue({
      data: { message: 'If an account exists, we sent a reset link.' },
    });
    renderForgotPassword();

    await user.type(inputNamed('email'), 'ada@example.com');
    await user.click(submitButton());

    expect(await screen.findByText('forgot-password-sent-title')).toBeTruthy();
    expect(screen.getByText('forgot-password-sent-hint')).toBeTruthy();
    expect(submitButton().textContent).toContain('forgot-password-resend');
    expect(performForgotPassword).toHaveBeenCalledOnce();

    await user.click(submitButton());

    expect(performForgotPassword).toHaveBeenCalledTimes(2);
  });

  it('marks the submit button busy while the request is in flight', async () => {
    const user = userEvent.setup();
    performForgotPassword.mockReturnValue(new Promise(() => undefined));
    renderForgotPassword();

    await user.type(inputNamed('email'), 'ada@example.com');
    await user.click(submitButton());

    expect(submitButton().disabled).toBe(true);
  });

  it('links back to the login page', () => {
    renderForgotPassword();

    expect(
      screen
        .getByRole('link', { name: 'forgot-password-back' })
        .getAttribute('href'),
    ).toBe('/login');
  });
});
