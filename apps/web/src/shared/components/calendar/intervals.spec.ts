import { parseTime } from '@practio/dates';
import { describe, expect, it } from 'vitest';
import {
  durationInMinutes,
  formatClockTime,
  checkIsIntersecting,
  checkIsIntervalInside,
} from './intervals';

const interval = (start: string, end: string, date = '2026-11-19') => ({
  date,
  start: parseTime(start),
  end: parseTime(end),
});

describe('checkIsIntervalInside', () => {
  const slots = [interval('09:00', '12:00'), interval('13:00', '17:00')];

  it('is true inside a slot, edges included', () => {
    expect(checkIsIntervalInside(interval('10:00', '11:00'), slots)).toBe(true);
    expect(checkIsIntervalInside(interval('09:00', '12:00'), slots)).toBe(true);
  });

  it('is false across a gap or outside every slot', () => {
    expect(checkIsIntervalInside(interval('11:00', '14:00'), slots)).toBe(
      false,
    );
    expect(checkIsIntervalInside(interval('08:00', '09:30'), slots)).toBe(
      false,
    );
    expect(checkIsIntervalInside(interval('10:00', '11:00'), [])).toBe(false);
  });

  it('is true across slots that touch', () => {
    const touching = [interval('09:00', '13:00'), interval('13:00', '18:00')];

    expect(checkIsIntervalInside(interval('12:00', '14:00'), touching)).toBe(
      true,
    );
  });

  it('is false on another day', () => {
    expect(
      checkIsIntervalInside(interval('10:00', '11:00', '2026-11-20'), slots),
    ).toBe(false);
  });

  it('does not join touching slots of different days', () => {
    const split = [
      interval('09:00', '13:00'),
      interval('13:00', '18:00', '2026-11-20'),
    ];

    expect(checkIsIntervalInside(interval('12:00', '14:00'), split)).toBe(
      false,
    );
  });
});

describe('checkIsIntersecting', () => {
  const base = interval('10:00', '12:00');

  it('is true when they overlap or one contains the other', () => {
    expect(checkIsIntersecting(base, interval('11:00', '13:00'))).toBe(true);
    expect(checkIsIntersecting(base, interval('10:30', '11:00'))).toBe(true);
    expect(checkIsIntersecting(base, interval('09:00', '13:00'))).toBe(true);
    expect(checkIsIntersecting(base, base)).toBe(true);
  });

  it('is false when they only touch or are apart', () => {
    expect(checkIsIntersecting(base, interval('12:00', '13:00'))).toBe(false);
    expect(checkIsIntersecting(base, interval('08:00', '10:00'))).toBe(false);
    expect(checkIsIntersecting(base, interval('14:00', '15:00'))).toBe(false);
  });

  it('is false for the same times on another day', () => {
    expect(
      checkIsIntersecting(base, interval('10:00', '12:00', '2026-11-20')),
    ).toBe(false);
  });
});

describe('durationInMinutes', () => {
  it('counts whole minutes', () => {
    expect(durationInMinutes(interval('10:00', '11:30'))).toBe(90);
    expect(durationInMinutes(interval('10:00', '10:00'))).toBe(0);
  });
});

describe('formatClockTime', () => {
  it('formats minutes as HH:mm, with the end of the day as 24:00', () => {
    expect(formatClockTime(570)).toBe('09:30');
    expect(formatClockTime(0)).toBe('00:00');
    expect(formatClockTime(24 * 60)).toBe('24:00');
  });
});
