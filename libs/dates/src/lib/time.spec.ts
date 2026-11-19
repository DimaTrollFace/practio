import { describe, expect, it } from 'vitest';
import { formatTime, parseTime, TIME_PATTERN } from './time.js';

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
