import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/render';
import { InputPassword } from './input-password';

function passwordInput(): HTMLInputElement {
  const input = document.querySelector('input');
  if (!(input instanceof HTMLInputElement)) {
    throw new Error('Expected a password input');
  }

  return input;
}

describe('InputPassword', () => {
  it('toggles between a hidden and a visible password', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <InputPassword label="Password" value="secret" onChange={vi.fn()} />,
    );

    expect(passwordInput().type).toBe('password');

    await user.click(
      screen.getByRole('button', { name: 'login-show-password' }),
    );

    expect(passwordInput().type).toBe('text');
    expect(
      screen.getByRole('button', { name: 'login-hide-password' }),
    ).toBeTruthy();

    await user.click(
      screen.getByRole('button', { name: 'login-hide-password' }),
    );

    expect(passwordInput().type).toBe('password');
    expect(
      screen.getByRole('button', { name: 'login-show-password' }),
    ).toBeTruthy();
  });
});
