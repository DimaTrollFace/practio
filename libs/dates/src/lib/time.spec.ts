import { describe, expect, it } from 'vitest';
import { formatTime, parseTime, TIME_PATTERN, timeToDate } from './time.js';

describe('TIME_PATTERN', () => {
  it('accepts HH:mm from 00:00 to 23:59', () => {
    expect(TIME_PATTERN.test('00:00')).toBe(true);
    expect(TIME_PATTERN.test('09:30')).toBe(true);
    expect(TIME_PATTERN.test('23:59')).toBe(true);
  });

  it('rejects other shapes and out-of-range values', () => {
    expect(TIME_PATTERN.test('24:00')).toBe(false);
    expect(TIME_PATTERN.test('9:30')).toBe(false);
    expect(TIME_PATTERN.test('09:60')).toBe(false);
    expect(TIME_PATTERN.test('09:30:00')).toBe(false);
  });
});

describe('parseTime', () => {
  it('returns minutes since midnight', () => {
    expect(parseTime('00:00')).toBe(0);
    expect(parseTime('09:30')).toBe(570);
    expect(parseTime('23:59')).toBe(1439);
  });

  it('reads HH:mm:ss and drops the seconds', () => {
    expect(parseTime('09:30:00')).toBe(570);
    expect(parseTime('09:30:59')).toBe(570);
  });

  it('throws on an invalid time', () => {
    expect(() => parseTime('25:00')).toThrow(RangeError);
    expect(() => parseTime('09:30:60')).toThrow(RangeError);
    expect(() => parseTime('9:30')).toThrow(RangeError);
  });
});

describe('formatTime', () => {
  it('pads hours and minutes', () => {
    expect(formatTime(0)).toBe('00:00');
    expect(formatTime(570)).toBe('09:30');
    expect(formatTime(1439)).toBe('23:59');
  });

  it('throws outside a day', () => {
    expect(() => formatTime(-1)).toThrow(RangeError);
    expect(() => formatTime(1440)).toThrow(RangeError);
    expect(() => formatTime(1.5)).toThrow(RangeError);
  });
});

describe('timeToDate', () => {
  const date = new Date(2026, 10, 19, 17, 45, 12, 345);

  it('sets the time of day on the given date', () => {
    const result = timeToDate('09:30', { date });

    expect(result).toEqual(new Date(2026, 10, 19, 9, 30, 0, 0));
  });

  it('accepts HH:mm:ss and drops seconds', () => {
    expect(timeToDate('09:30:45', { date })).toEqual(
      new Date(2026, 10, 19, 9, 30, 0, 0),
    );
  });

  it('does not mutate the given date', () => {
    timeToDate('09:30', { date });

    expect(date).toEqual(new Date(2026, 10, 19, 17, 45, 12, 345));
  });

  it('throws on an invalid time', () => {
    expect(() => timeToDate('24:00', { date })).toThrow(RangeError);
  });

  describe('with timeZone', () => {
    it('returns the instant the zone clocks show the time', () => {
      expect(
        timeToDate('09:30', { date, timeZone: 'Europe/Kyiv' }).toISOString(),
      ).toBe('2026-11-19T07:30:00.000Z');
      expect(
        timeToDate('09:30', {
          date,
          timeZone: 'America/New_York',
        }).toISOString(),
      ).toBe('2026-11-19T14:30:00.000Z');
      expect(timeToDate('09:30', { date, timeZone: 'UTC' }).toISOString()).toBe(
        '2026-11-19T09:30:00.000Z',
      );
    });

    it('uses summer time when it is in force', () => {
      const summer = new Date(2026, 6, 1);

      expect(
        timeToDate('09:30', {
          date: summer,
          timeZone: 'Europe/Kyiv',
        }).toISOString(),
      ).toBe('2026-07-01T06:30:00.000Z');
    });

    it('moves a time skipped by spring-forward back by the gap', () => {
      // Kyiv, 2026-03-29: clocks jump from 03:00 to 04:00.
      const springForward = new Date(2026, 2, 29);

      expect(
        timeToDate('03:30', {
          date: springForward,
          timeZone: 'Europe/Kyiv',
        }).toISOString(),
      ).toBe('2026-03-29T00:30:00.000Z'); // 02:30 local
    });

    it('takes the later of a time repeated by fall-back', () => {
      // Kyiv, 2026-10-25: clocks go back from 04:00 to 03:00.
      const fallBack = new Date(2026, 9, 25);

      expect(
        timeToDate('03:30', {
          date: fallBack,
          timeZone: 'Europe/Kyiv',
        }).toISOString(),
      ).toBe('2026-10-25T01:30:00.000Z'); // 03:30 standard time
    });

    it('throws on an unknown zone', () => {
      expect(() =>
        timeToDate('09:30', { date, timeZone: 'Mars/Olympus' }),
      ).toThrow(RangeError);
    });
  });
});
