import { describe, expect, it } from 'vitest';
import { dayjs } from './dayjs.js';
import { atTime, formatTime, parseTime, TIME_PATTERN } from './time.js';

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

describe('atTime', () => {
  const at = (day: string, time: string, timeZone?: string) =>
    atTime({ day: dayjs(day, 'YYYY-MM-DD', true), time, timeZone });

  it('returns the moment the zone clocks show the time', () => {
    expect(at('2026-11-19', '09:30', 'Europe/Kyiv').toISOString()).toBe(
      '2026-11-19T07:30:00.000Z',
    );
    expect(at('2026-11-19', '09:30', 'America/New_York').toISOString()).toBe(
      '2026-11-19T14:30:00.000Z',
    );
    expect(at('2026-11-19', '09:30', 'UTC').toISOString()).toBe(
      '2026-11-19T09:30:00.000Z',
    );
  });

  it('reads the day on its own clocks', () => {
    // 23:30 UTC on the 18th is already the 19th in Kyiv.
    const day = dayjs('2026-11-18T23:30:00Z').tz('Europe/Kyiv');

    expect(
      atTime({ day, time: '09:30', timeZone: 'Europe/Kyiv' }).toISOString(),
    ).toBe('2026-11-19T07:30:00.000Z');
  });

  it('uses the local zone without one', () => {
    const result = at('2026-11-19', '09:30');

    expect(result.format('YYYY-MM-DD HH:mm')).toBe('2026-11-19 09:30');
  });

  it('accepts HH:mm:ss and drops seconds', () => {
    expect(at('2026-11-19', '09:30:45', 'UTC').toISOString()).toBe(
      '2026-11-19T09:30:00.000Z',
    );
  });

  it('uses summer time when it is in force', () => {
    expect(at('2026-07-01', '09:30', 'Europe/Kyiv').toISOString()).toBe(
      '2026-07-01T06:30:00.000Z',
    );
  });

  it('moves a time skipped by spring-forward forward by the gap', () => {
    // Kyiv, 2026-03-29: clocks jump from 03:00 to 04:00.
    expect(at('2026-03-29', '03:30', 'Europe/Kyiv').toISOString()).toBe(
      '2026-03-29T01:30:00.000Z', // 04:30 local
    );
  });

  it('takes the later of a time repeated by fall-back', () => {
    // Kyiv, 2026-10-25: clocks go back from 04:00 to 03:00.
    expect(at('2026-10-25', '03:30', 'Europe/Kyiv').toISOString()).toBe(
      '2026-10-25T01:30:00.000Z', // 03:30 standard time
    );
  });

  it('throws on an invalid time', () => {
    expect(() => at('2026-11-19', '24:00', 'UTC')).toThrow(RangeError);
  });

  it('throws on an unknown zone', () => {
    expect(() => at('2026-11-19', '09:30', 'Mars/Olympus')).toThrow(RangeError);
  });
});
