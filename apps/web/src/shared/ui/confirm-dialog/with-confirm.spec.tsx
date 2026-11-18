import { Button } from '@mui/material';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { setupUser } from '@/test/user';
import { type ConfirmOptions, withConfirm } from './with-confirm';

const ConfirmButton = withConfirm(Button);

const confirm: ConfirmOptions = {
  title: 'Delete?',
  children: 'This cannot be undone.',
};

type ButtonProps = {
  onClick?: () => unknown;
  confirm?: ConfirmOptions | false;
};

function view(props: ButtonProps, parentClick = vi.fn()) {
  return (
    <div onClick={parentClick}>
      <ConfirmButton data-testid="action" confirm={confirm} {...props}>
        Delete
      </ConfirmButton>
    </div>
  );
}

function renderButton(props: ButtonProps = {}) {
  const parentClick = vi.fn();
  const { rerender } = render(view(props, parentClick));
  return {
    parentClick,
    rerender: (next: ButtonProps) => rerender(view(next, parentClick)),
  };
}

describe('withConfirm', () => {
  it('opens the dialog instead of running onClick', async () => {
    const user = setupUser();
    const onClick = vi.fn();
    renderButton({ onClick });

    await user.click(screen.getByTestId('action'));

    expect(screen.queryByTestId('confirm-dialog')).not.toBeNull();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('runs onClick once on agree and closes', async () => {
    const user = setupUser();
    const onClick = vi.fn();
    renderButton({ onClick });

    await user.click(screen.getByTestId('action'));
    await user.click(screen.getByTestId('confirm-dialog-agree'));

    expect(onClick).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(screen.queryByTestId('confirm-dialog')).toBeNull(),
    );
  });

  it('closes without running onClick on decline', async () => {
    const user = setupUser();
    const onClick = vi.fn();
    renderButton({ onClick });

    await user.click(screen.getByTestId('action'));
    await user.click(screen.getByTestId('confirm-dialog-decline'));

    expect(onClick).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(screen.queryByTestId('confirm-dialog')).toBeNull(),
    );
  });

  it('closes without running onClick on Escape', async () => {
    const user = setupUser();
    const onClick = vi.fn();
    renderButton({ onClick });

    await user.click(screen.getByTestId('action'));
    await user.keyboard('{Escape}');

    expect(onClick).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(screen.queryByTestId('confirm-dialog')).toBeNull(),
    );
  });

  it('passes isLoading through to the dialog', async () => {
    const user = setupUser();
    const onClick = vi.fn();
    const { rerender } = renderButton({ onClick });

    await user.click(screen.getByTestId('action'));
    rerender({ onClick, confirm: { ...confirm, isLoading: true } });

    expect(screen.getByTestId('confirm-dialog-agree')).toHaveProperty(
      'disabled',
      true,
    );
    expect(screen.getByTestId('confirm-dialog-decline')).toHaveProperty(
      'disabled',
      true,
    );
  });

  it('runs onClick straight away when confirm is off', async () => {
    const user = setupUser();
    const onClick = vi.fn();
    renderButton({ onClick, confirm: false });

    await user.click(screen.getByTestId('action'));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('confirm-dialog')).toBeNull();
  });

  it('does not let the click reach a parent', async () => {
    const user = setupUser();
    const { parentClick } = renderButton({ onClick: vi.fn() });

    await user.click(screen.getByTestId('action'));

    expect(parentClick).not.toHaveBeenCalled();
  });
});
