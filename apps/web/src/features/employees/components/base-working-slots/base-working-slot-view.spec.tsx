import { dayjs } from '@practio/dates';
import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { setupUser } from '@/test/user';
import type { WorkingSlot } from './types';
import { BaseWorkingSlotView } from './base-working-slot-view';

const slot: WorkingSlot = {
  id: '1',
  dayOfWeek: 1,
  startTime: '09:00',
  endTime: '12:30',
  // On the clocks of the zone `renderWithProviders` gives the clinic.
  start: dayjs.tz('2026-11-16 09:00', 'Europe/Warsaw').toDate(),
  end: dayjs.tz('2026-11-16 12:30', 'Europe/Warsaw').toDate(),
};

function renderView({
  onDelete = vi.fn(),
  disabled = false,
}: {
  onDelete?: () => void | Promise<void>;
  disabled?: boolean;
} = {}) {
  const onEdit = vi.fn();
  renderWithProviders(
    <BaseWorkingSlotView
      slot={slot}
      onDelete={onDelete}
      onEdit={onEdit}
      disabled={disabled}
    />,
  );
  return { onEdit, onDelete };
}

const actions = () =>
  screen.getByTestId<HTMLButtonElement>('base-working-slot-actions');

async function chooseDelete() {
  const user = setupUser();
  await user.click(actions());
  await user.click(await screen.findByTestId('base-working-slot-delete'));
  return user;
}

describe('BaseWorkingSlotView', () => {
  it('shows the time range', () => {
    renderView();

    const content = screen.getByTestId('base-working-slot-content').textContent;
    expect(content).toContain('09:00 - 12:30');
  });

  it('labels the actions button', () => {
    renderView();

    expect(actions().getAttribute('aria-label')).toBe(
      'employee-schedule-slot-actions',
    );
  });

  it('disables the actions button', () => {
    renderView({ disabled: true });

    expect(actions().disabled).toBe(true);
  });

  it('edits from the menu', async () => {
    const user = setupUser();
    const { onEdit } = renderView();

    await user.click(actions());
    await user.click(await screen.findByTestId('base-working-slot-edit'));

    expect(onEdit).toHaveBeenCalledTimes(1);
  });

  it('edits on double-click', async () => {
    const user = setupUser();
    const { onEdit } = renderView();

    await user.dblClick(screen.getByTestId('base-working-slot-content'));

    expect(onEdit).toHaveBeenCalled();
  });

  it('edits from the keyboard with Enter or Space', async () => {
    const user = setupUser();
    const { onEdit } = renderView();

    screen.getByTestId('base-working-slot-content').focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');

    expect(onEdit).toHaveBeenCalledTimes(2);
  });

  it('does not edit while disabled', async () => {
    const user = setupUser();
    const { onEdit } = renderView({ disabled: true });
    const content = screen.getByTestId('base-working-slot-content');

    await user.dblClick(content);
    content.focus();
    await user.keyboard('{Enter}');

    expect(onEdit).not.toHaveBeenCalled();
    expect(content.tabIndex).toBe(-1);
  });

  it('asks before deleting and deletes on agree', async () => {
    const { onDelete } = renderView();

    const user = await chooseDelete();

    expect(onDelete).not.toHaveBeenCalled();

    await user.click(await screen.findByTestId('confirm-dialog-agree'));

    expect(onDelete).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(screen.queryByTestId('confirm-dialog')).toBeNull(),
    );
  });

  it('does not delete on decline', async () => {
    const { onDelete } = renderView();

    const user = await chooseDelete();
    await user.click(await screen.findByTestId('confirm-dialog-decline'));

    expect(onDelete).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(screen.queryByTestId('confirm-dialog')).toBeNull(),
    );
  });

  it('keeps the dialog open until a returned promise settles', async () => {
    let finish: () => void = () => undefined;
    const onDelete = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    renderView({ onDelete });

    const user = await chooseDelete();
    await user.click(await screen.findByTestId('confirm-dialog-agree'));

    expect(screen.getByTestId('confirm-dialog')).toBeTruthy();
    expect(
      screen.getByTestId<HTMLButtonElement>('confirm-dialog-agree').disabled,
    ).toBe(true);

    finish();

    await waitFor(() =>
      expect(screen.queryByTestId('confirm-dialog')).toBeNull(),
    );
  });
});
