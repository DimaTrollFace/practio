import { describe, expect, it, vi } from 'vitest';
import { setServerErrors } from './set-server-errors';

describe('setServerErrors', () => {
  it('sets each error on its field as a server error', () => {
    const setError = vi.fn();

    setServerErrors<{ email: string; phone: string }>(setError, {
      email: 'employee-email-taken',
      phone: 'patient-phone-invalid',
    });

    expect(setError).toHaveBeenCalledTimes(2);
    expect(setError).toHaveBeenCalledWith('email', {
      type: 'server',
      message: 'employee-email-taken',
    });
    expect(setError).toHaveBeenCalledWith('phone', {
      type: 'server',
      message: 'patient-phone-invalid',
    });
  });

  it('sets nothing without errors', () => {
    const setError = vi.fn();

    setServerErrors(setError, undefined);

    expect(setError).not.toHaveBeenCalled();
  });
});
