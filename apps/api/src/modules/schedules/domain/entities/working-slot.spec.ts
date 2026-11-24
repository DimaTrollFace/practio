import { describe, expect, it } from 'vitest';
import { InvalidTimeRangeError } from '../errors/invalid-time-range.error';
import { assertValidSlotTimes, checkIsSlotOverlapping } from './working-slot';

const at = (hours: number, minutes = 0) => hours * 60 + minutes;

describe('assertValidSlotTimes', () => {
  it('accepts a start before the end', () => {
    expect(() =>
      assertValidSlotTimes({ dayOfWeek: 1, start: at(9), end: at(9, 1) }),
    ).not.toThrow();
  });

  it.each([
    ['an equal start and end', at(9), at(9)],
    ['a start after the end', at(18), at(9)],
  ])('rejects %s', (_label, start, end) => {
    expect(() => assertValidSlotTimes({ dayOfWeek: 1, start, end })).toThrow(
      InvalidTimeRangeError,
    );
  });
});

describe('checkIsSlotOverlapping', () => {
  const morning = { dayOfWeek: 1 as const, start: at(9), end: at(13) };

  it('is true for slots sharing time on the same day', () => {
    expect(
      checkIsSlotOverlapping(morning, {
        dayOfWeek: 1,
        start: at(12),
        end: at(18),
      }),
    ).toBe(true);
    expect(
      checkIsSlotOverlapping(morning, {
        dayOfWeek: 1,
        start: at(10),
        end: at(11),
      }),
    ).toBe(true);
  });

  it('is false for slots that only touch', () => {
    expect(
      checkIsSlotOverlapping(morning, {
        dayOfWeek: 1,
        start: at(13),
        end: at(18),
      }),
    ).toBe(false);
  });

  it('is false for the same hours on another day', () => {
    expect(checkIsSlotOverlapping(morning, { ...morning, dayOfWeek: 2 })).toBe(
      false,
    );
  });
});
