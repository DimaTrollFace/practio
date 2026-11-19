import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { setupUser } from '@/test/user';
import { DialogConfirm, type DialogConfirmProps } from './confirm-dialog';

function renderDialog(props: Partial<DialogConfirmProps> = {}) {
  const handlers = {
    onAgree: vi.fn(),
    onDecline: vi.fn(),
  };
  render(
    <DialogConfirm {...handlers} {...props}>
      This cannot be undone.
    </DialogConfirm>,
  );
  return handlers;
}

describe('DialogConfirm', () => {
  it('declines on Escape', async () => {
    const user = setupUser();
    const { onDecline } = renderDialog();

    await user.keyboard('{Escape}');

    expect(onDecline).toHaveBeenCalledTimes(1);
  });

  it('calls onClose instead of onDecline on Escape when given', async () => {
    const user = setupUser();
    const onClose = vi.fn();
    const { onDecline } = renderDialog({ onClose });

    await user.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onDecline).not.toHaveBeenCalled();
  });

  // The request is running; closing would hide its outcome.
  it('ignores Escape while loading', async () => {
    const user = setupUser();
    const onClose = vi.fn();
    const { onDecline } = renderDialog({ onClose, isLoading: true });

    await user.keyboard('{Escape}');

    expect(onClose).not.toHaveBeenCalled();
    expect(onDecline).not.toHaveBeenCalled();
    expect(screen.getByTestId('confirm-dialog')).toBeTruthy();
  });
});
