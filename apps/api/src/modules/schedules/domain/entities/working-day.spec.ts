import { describe, expect, it } from 'vitest';
import { resolveWorkingDays, WorkingDaySource } from './working-day';
import { buildWorkingSlot } from './working-slot.fixture';
import { buildWorkingSlotOverride } from './working-slot-override.fixture';

const at = (hours: number, minutes = 0) => hours * 60 + minutes;

// 2026-11-23 is a Monday.
const MONDAY = '2026-11-23';
const TUESDAY = '2026-11-24';
const WEDNESDAY = '2026-11-25';

describe('resolveWorkingDays', () => {
  it('takes the weekly slots of the day, ordered by start', () => {
    const days = resolveWorkingDays({
      dates: [MONDAY],
      slots: [
        buildWorkingSlot({ dayOfWeek: 1, start: at(14), end: at(18) }),
        buildWorkingSlot({ dayOfWeek: 1, start: at(9), end: at(13) }),
        buildWorkingSlot({ dayOfWeek: 2, start: at(8), end: at(12) }),
      ],
      overrides: [],
    });

    expect(days).toEqual([
      {
        date: MONDAY,
        source: WorkingDaySource.Weekly,
        intervals: [
          { start: at(9), end: at(13) },
          { start: at(14), end: at(18) },
        ],
      },
    ]);
  });

  it('replaces the weekly slots with the overrides of the date', () => {
    const days = resolveWorkingDays({
      dates: [MONDAY, TUESDAY],
      slots: [
        buildWorkingSlot({ dayOfWeek: 1, start: at(9), end: at(18) }),
        buildWorkingSlot({ dayOfWeek: 2, start: at(9), end: at(18) }),
      ],
      overrides: [
        buildWorkingSlotOverride({ date: TUESDAY, start: at(15), end: at(17) }),
        buildWorkingSlotOverride({ date: TUESDAY, start: at(10), end: at(12) }),
      ],
    });

    expect(days).toEqual([
      {
        date: MONDAY,
        source: WorkingDaySource.Weekly,
        intervals: [{ start: at(9), end: at(18) }],
      },
      {
        date: TUESDAY,
        source: WorkingDaySource.Override,
        intervals: [
          { start: at(10), end: at(12) },
          { start: at(15), end: at(17) },
        ],
      },
    ]);
  });

  it('applies an override on a day without weekly slots', () => {
    const [day] = resolveWorkingDays({
      dates: [WEDNESDAY],
      slots: [],
      overrides: [
        buildWorkingSlotOverride({
          date: WEDNESDAY,
          start: at(10),
          end: at(14),
        }),
      ],
    });

    expect(day).toEqual({
      date: WEDNESDAY,
      source: WorkingDaySource.Override,
      intervals: [{ start: at(10), end: at(14) }],
    });
  });

  it('gives a day with neither no intervals', () => {
    const [day] = resolveWorkingDays({
      dates: [WEDNESDAY],
      slots: [buildWorkingSlot({ dayOfWeek: 1 })],
      overrides: [buildWorkingSlotOverride({ date: TUESDAY })],
    });

    expect(day).toEqual({
      date: WEDNESDAY,
      source: WorkingDaySource.Weekly,
      intervals: [],
    });
  });
});
