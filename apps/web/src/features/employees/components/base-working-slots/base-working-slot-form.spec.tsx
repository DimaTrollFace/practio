import { screen, waitFor } from '@testing-library/react';
import { type ReactNode, useEffect } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { setupUser } from '@/test/user';
import { BaseWorkingSlotForm } from './base-working-slot-form';

interface HarnessProps {
  isLoading?: boolean;
  submitLabel?: ReactNode;
  /** Set on mount, as a container does after a failed save. */
  rootError?: { name: 'root' | 'root.server'; message?: string };
  onClose: () => void;
  onSubmit: () => void;
}

function Harness({ isLoading = false, rootError, ...rest }: HarnessProps) {
  const form = useForm();
  const { setError } = form;

  useEffect(() => {
    if (rootError) setError(rootError.name, { message: rootError.message });
  }, [rootError, setError]);

  return (
    <FormProvider {...form}>
      <BaseWorkingSlotForm isLoading={isLoading} {...rest}>
        <input data-testid="field" />
      </BaseWorkingSlotForm>
    </FormProvider>
  );
}

function renderForm(props: Partial<HarnessProps> = {}) {
  const onClose = vi.fn();
  const onSubmit = vi.fn();
  renderWithProviders(
    <Harness onClose={onClose} onSubmit={onSubmit} {...props} />,
  );
  return { onClose, onSubmit };
}

const cancel = () =>
  screen.getByTestId<HTMLButtonElement>('base-working-slot-form-cancel');
const submit = () =>
  screen.getByTestId<HTMLButtonElement>('base-working-slot-form-submit');
const generalError = () =>
  screen.getByTestId('base-working-slot-general-error');

describe('BaseWorkingSlotForm', () => {
  it('renders the fields', () => {
    renderForm();

    expect(screen.getByTestId('field')).toBeTruthy();
  });

  it('cancels and submits', async () => {
    const user = setupUser();
    const { onClose, onSubmit } = renderForm();

    await user.click(cancel());
    await user.click(submit());

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('disables both buttons while loading', () => {
    renderForm({ isLoading: true });

    expect(cancel().disabled).toBe(true);
    expect(submit().disabled).toBe(true);
  });

  it('labels the submit button "create" by default', () => {
    renderForm();

    expect(submit().textContent).toBe('action-create');
  });

  it('takes a custom submit label', () => {
    renderForm({ submitLabel: 'action-save' });

    expect(submit().textContent).toBe('action-save');
  });

  it("shows the root error's message", async () => {
    renderForm({ rootError: { name: 'root', message: 'Slots overlap' } });

    await waitFor(() =>
      expect(generalError().textContent).toContain('Slots overlap'),
    );
  });

  it('falls back to a generic message without one', async () => {
    renderForm({ rootError: { name: 'root.server' } });

    await waitFor(() =>
      expect(generalError().textContent).toContain(
        'employee-schedule-save-failed',
      ),
    );
  });

  it('submits on Enter in a field', async () => {
    const user = setupUser();
    const { onSubmit } = renderForm();

    await user.type(screen.getByTestId('field'), '{Enter}');

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('does not submit on Enter while loading', async () => {
    const user = setupUser();
    const { onSubmit } = renderForm({ isLoading: true });

    await user.type(screen.getByTestId('field'), '{Enter}');

    expect(onSubmit).not.toHaveBeenCalled();
  });
});
