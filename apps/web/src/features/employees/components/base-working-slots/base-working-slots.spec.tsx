import { dayjs } from '@practio/dates';
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { setupUser } from '@/test/user';
import type {
  BaseWorkingSlotsCreateProps,
  BaseWorkingSlotsEditProps,
  WorkingSlotSchedule,
  BaseWorkingSlotsViewProps,
} from './types';
import { BaseWorkingSlots } from './base-working-slots';

// Bare containers: the feature's real ones render forms and call the API.
function View({ slot, onEdit }: BaseWorkingSlotsViewProps) {
  return (
    <div data-testid={`view-${slot.id}`}>
      <button data-testid={`open-edit-${slot.id}`} onClick={onEdit} />
    </div>
  );
}

function Edit({ slot, onView }: BaseWorkingSlotsEditProps) {
  return (
    <div data-testid={`edit-${slot.id}`}>
      <button data-testid={`close-edit-${slot.id}`} onClick={onView} />
    </div>
  );
}

// Monday 16 to Sunday 22 November 2026, in the zone `renderWithProviders`
// gives the clinic.
const week = Array.from({ length: 7 }, (_, index) =>
  dayjs.tz('2026-11-16', 'Europe/Warsaw').add(index, 'day').toDate(),
);

function Create({ dayOfWeek, onClose }: BaseWorkingSlotsCreateProps) {
  return (
    <div data-testid={`create-${dayOfWeek}`}>
      <button data-testid={`close-create-${dayOfWeek}`} onClick={onClose} />
    </div>
  );
}

const schedule = (
  overrides: Partial<WorkingSlotSchedule> & Pick<WorkingSlotSchedule, 'id'>,
): WorkingSlotSchedule => ({
  dayOfWeek: 1,
  startTime: '09:00',
  endTime: '12:00',
  ...overrides,
});

function renderSlots(
  schedules: WorkingSlotSchedule[],
  { readOnly }: { readOnly?: boolean } = {},
) {
  renderWithProviders(
    <BaseWorkingSlots
      schedules={schedules}
      dates={week}
      readOnly={readOnly}
      ComponentCreateContainer={Create}
      ComponentViewContainer={View}
      ComponentEditContainer={Edit}
    />,
  );
}

const day = (dayOfWeek: number) =>
  screen.getByTestId(`base-working-slots-day-${dayOfWeek}`);

const viewIds = (dayOfWeek: number) =>
  within(day(dayOfWeek))
    .queryAllByTestId(/^view-/)
    .map((element) => element.dataset.testid);

describe('BaseWorkingSlots', () => {
  it('renders a column for each ISO day of the week', () => {
    renderSlots([]);

    for (const dayOfWeek of [1, 2, 3, 4, 5, 6, 7]) {
      expect(day(dayOfWeek)).toBeTruthy();
    }
  });

  it("puts each slot in its day's column, Sunday as 7", () => {
    renderSlots([
      schedule({ id: '1', dayOfWeek: 1 }),
      schedule({ id: '2', dayOfWeek: 7 }),
    ]);

    expect(viewIds(1)).toEqual(['view-1']);
    expect(viewIds(7)).toEqual(['view-2']);
    expect(viewIds(3)).toEqual([]);
  });

  it('orders the slots of a day by start time', () => {
    renderSlots([
      schedule({ id: '1', startTime: '14:00', endTime: '18:00' }),
      schedule({ id: '2', startTime: '08:00', endTime: '20:00' }),
      schedule({ id: '3', startTime: '10:00:00', endTime: '11:00:00' }),
    ]);

    expect(viewIds(1)).toEqual(['view-2', 'view-3', 'view-1']);
  });

  it('switches a slot between view and edit', async () => {
    const user = setupUser();
    renderSlots([schedule({ id: '1' })]);

    await user.click(screen.getByTestId('open-edit-1'));

    expect(screen.queryByTestId('view-1')).toBeNull();
    expect(screen.getByTestId('edit-1')).toBeTruthy();

    await user.click(screen.getByTestId('close-edit-1'));

    expect(screen.getByTestId('view-1')).toBeTruthy();
  });

  it("opens the create container for the add button's day", async () => {
    const user = setupUser();
    renderSlots([]);

    await user.click(within(day(3)).getByTestId('base-working-slot-add'));

    expect(within(day(3)).getByTestId('create-3')).toBeTruthy();

    await user.click(screen.getByTestId('close-create-3'));

    expect(screen.queryByTestId('create-3')).toBeNull();
  });

  it('hides the add buttons when read-only', () => {
    renderSlots([schedule({ id: '1' })], { readOnly: true });

    expect(screen.queryAllByTestId('base-working-slot-add')).toEqual([]);
    expect(screen.getByTestId('view-1')).toBeTruthy();
  });
});
