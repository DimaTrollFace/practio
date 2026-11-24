import { describe, expect, it } from 'vitest';
import { InvalidTimeRangeError } from '../errors/invalid-time-range.error';
import {
  assertValidOverrideTimes,
  checkIsOverrideOverlapping,
} from './working-slot-override';

const at = (hours: number, minutes = 0) => hours * 60 + minutes;
const DATE = '2026-11-21';

describe('assertValidOverrideTimes', () => {
  it('accepts a start before the end', () => {
    expect(() =>
      assertValidOverrideTimes({ date: DATE, start: at(9), end: at(9, 1) }),
    ).not.toThrow();
  });

  it.each([
    ['an equal start and end', at(9), at(9)],
    ['a start after the end', at(18), at(9)],
  ])('rejects %s', (_label, start, end) => {
    expect(() => assertValidOverrideTimes({ date: DATE, start, end })).toThrow(
      InvalidTimeRangeError,
    );
  });
});

describe('checkIsOverrideOverlapping', () => {
  const morning = { date: DATE, start: at(9), end: at(13) };

  it('is true for overrides sharing time on the same date', () => {
    expect(
      checkIsOverrideOverlapping(morning, {
        date: DATE,
        start: at(12),
        end: at(18),
      }),
    ).toBe(true);
    expect(
      checkIsOverrideOverlapping(morning, {
        date: DATE,
        start: at(10),
        end: at(11),
      }),
    ).toBe(true);
  });

  it('is false for overrides that only touch', () => {
    expect(
      checkIsOverrideOverlapping(morning, {
        date: DATE,
        start: at(13),
        end: at(18),
      }),
    ).toBe(false);
  });

  it('is false for the same hours on another date', () => {
    expect(
      checkIsOverrideOverlapping(morning, { ...morning, date: '2026-11-28' }),
    ).toBe(false);
  });
});
