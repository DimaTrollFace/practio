import { screen, within } from '@testing-library/react';
import { dayjs } from '@practio/dates';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { setupUser } from '@/test/user';
import { WeekPicker } from './week-picker';

// `renderWithProviders` gives the clinic this zone.
const ZONE = 'Europe/Warsaw';
const day = (value: string) => dayjs.tz(value, ZONE).toDate();

function renderPicker(value: Date) {
  const onChange = vi.fn<(weekStart: Date) => void>();
  renderWithProviders(<WeekPicker value={value} onChange={onChange} />);

  return { onChange };
}

const label = () =>
  (
    within(screen.getByTestId('week-picker-field')).getByRole(
      'textbox',
    ) as HTMLInputElement
  ).value;

describe('WeekPicker', () => {
  beforeEach(() => {
    // Only Date: user-event and MUI transitions keep their real timers.
    vi.useFakeTimers({ toFake: ['Date'], shouldAdvanceTime: true });
    vi.setSystemTime(day('2026-11-18 12:00'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the week from Monday to Sunday', () => {
    renderPicker(day('2026-11-18 12:00'));

    expect(label()).toBe('16 – 22 Nov 2026');
  });

  it('names both months when the week spans them', () => {
    renderPicker(day('2026-12-01 12:00'));
    expect(label()).toBe('30 Nov – 6 Dec 2026');
  });

  it('names both years when the week spans them', () => {
    renderPicker(day('2026-01-01 12:00'));
    expect(label()).toBe('29 Dec 2025 – 4 Jan 2026');
  });

  it('moves a week back and forward', async () => {
    const user = setupUser();
    const { onChange } = renderPicker(day('2026-11-18 12:00'));

    await user.click(screen.getByTestId('week-picker-previous'));
    expect(onChange).toHaveBeenLastCalledWith(day('2026-11-09'));

    await user.click(screen.getByTestId('week-picker-next'));
    expect(onChange).toHaveBeenLastCalledWith(day('2026-11-23'));
  });

  it('goes back to this week from the field', async () => {
    const user = setupUser();
    const { onChange } = renderPicker(day('2027-02-10 12:00'));

    await user.click(screen.getByTestId('week-picker-this-week'));

    expect(onChange).toHaveBeenCalledWith(day('2026-11-16'));
    // The button doesn't open the calendar behind it.
    expect(screen.queryByTestId('week-picker-calendar')).toBeNull();
  });

  it('turns the this-week button off on the current week', () => {
    renderPicker(day('2026-11-20 12:00'));

    expect(
      (screen.getByTestId('week-picker-this-week') as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });

  it("takes this week from the clinic's clocks, not the browser's", async () => {
    // Still Sunday the 22nd in UTC, already Monday the 23rd in the clinic.
    vi.setSystemTime(new Date('2026-11-22T23:30:00Z'));
    const user = setupUser();
    const { onChange } = renderPicker(day('2026-11-18 12:00'));

    await user.click(screen.getByTestId('week-picker-this-week'));

    expect(onChange).toHaveBeenCalledWith(day('2026-11-23'));
  });

  it("turns the this-week button off on the clinic's current week", () => {
    vi.setSystemTime(new Date('2026-11-22T23:30:00Z'));
    renderPicker(day('2026-11-23 12:00'));

    expect(
      (screen.getByTestId('week-picker-this-week') as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });

  // A Sunday ends its week: with Sunday-first weeks it would start one.
  it('picks the week of the day clicked in the calendar', async () => {
    const user = setupUser();
    const { onChange } = renderPicker(day('2026-11-04 12:00'));

    await user.click(screen.getByTestId('week-picker-field'));
    const calendar = await screen.findByTestId('week-picker-calendar');
    const sunday22 = within(calendar)
      .getAllByRole('gridcell')
      .find((cell) => cell.textContent === '22');
    expect(sunday22).toBeTruthy();
    await user.click(sunday22 as HTMLElement);

    expect(onChange).toHaveBeenCalledWith(day('2026-11-16'));
  });
});
