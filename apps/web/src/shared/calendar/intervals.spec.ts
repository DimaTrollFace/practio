import { describe, expect, it } from 'vitest';
import {
  durationInMinutes,
  intervalsIntersect,
  isIntervalInside,
} from './intervals';

const at = (time: string) => new Date(`2026-11-19T${time}:00Z`);
const interval = (start: string, end: string) => ({
  start: at(start),
  end: at(end),
});

describe('isIntervalInside', () => {
  const slots = [interval('09:00', '12:00'), interval('13:00', '17:00')];

  it('is true inside a slot, edges included', () => {
    expect(isIntervalInside(interval('10:00', '11:00'), slots)).toBe(true);
    expect(isIntervalInside(interval('09:00', '12:00'), slots)).toBe(true);
  });

  it('is false across a gap or outside every slot', () => {
    expect(isIntervalInside(interval('11:00', '14:00'), slots)).toBe(false);
    expect(isIntervalInside(interval('08:00', '09:30'), slots)).toBe(false);
    expect(isIntervalInside(interval('10:00', '11:00'), [])).toBe(false);
  });
});

describe('intervalsIntersect', () => {
  const base = interval('10:00', '12:00');

  it('is true when they overlap or one contains the other', () => {
    expect(intervalsIntersect(base, interval('11:00', '13:00'))).toBe(true);
    expect(intervalsIntersect(base, interval('10:30', '11:00'))).toBe(true);
    expect(intervalsIntersect(base, interval('09:00', '13:00'))).toBe(true);
    expect(intervalsIntersect(base, base)).toBe(true);
  });

  it('is false when they only touch or are apart', () => {
    expect(intervalsIntersect(base, interval('12:00', '13:00'))).toBe(false);
    expect(intervalsIntersect(base, interval('08:00', '10:00'))).toBe(false);
    expect(intervalsIntersect(base, interval('14:00', '15:00'))).toBe(false);
  });
});

describe('durationInMinutes', () => {
  it('counts whole minutes', () => {
    expect(durationInMinutes(interval('10:00', '11:30'))).toBe(90);
    expect(durationInMinutes(interval('10:00', '10:00'))).toBe(0);
  });
});
