import { AppointmentStatus } from '@practio/appointments';
import { describe, expect, it } from 'vitest';
import { InvalidTimeRangeError } from '../errors/invalid-time-range.error';
import {
  appointmentsOverlap,
  assertValidAppointmentTimes,
  blocksTime,
  fitsWorkingHours,
} from './appointment';

const at = (hours: number, minutes = 0) => hours * 60 + minutes;
const DATE = '2026-11-23';

describe('assertValidAppointmentTimes', () => {
  it('accepts a start before the end', () => {
    expect(() =>
      assertValidAppointmentTimes({ date: DATE, start: at(9), end: at(9, 1) }),
    ).not.toThrow();
  });

  it.each([
    ['an equal start and end', at(9), at(9)],
    ['a start after the end', at(18), at(9)],
  ])('rejects %s', (_label, start, end) => {
    expect(() =>
      assertValidAppointmentTimes({ date: DATE, start, end }),
    ).toThrow(InvalidTimeRangeError);
  });
});

describe('blocksTime', () => {
  it.each([
    AppointmentStatus.Scheduled,
    AppointmentStatus.Confirmed,
    AppointmentStatus.Arrived,
    AppointmentStatus.Completed,
  ])('holds the time when %s', (status) => {
    expect(blocksTime(status)).toBe(true);
  });

  it.each([AppointmentStatus.Cancelled, AppointmentStatus.NoShow])(
    'frees the time when %s',
    (status) => {
      expect(blocksTime(status)).toBe(false);
    },
  );
});

describe('appointmentsOverlap', () => {
  const ten = { date: DATE, start: at(10), end: at(11) };

  it('is true when the times share a minute on the same date', () => {
    expect(
      appointmentsOverlap(ten, { date: DATE, start: at(10, 59), end: at(12) }),
    ).toBe(true);
  });

  it('is false for times that only touch', () => {
    expect(
      appointmentsOverlap(ten, { date: DATE, start: at(11), end: at(12) }),
    ).toBe(false);
  });

  it('is false on another date', () => {
    expect(appointmentsOverlap(ten, { ...ten, date: '2026-11-24' })).toBe(
      false,
    );
  });
});

describe('fitsWorkingHours', () => {
  const times = (start: number, end: number) => ({ date: DATE, start, end });
  const day = [
    { start: at(13), end: at(18) },
    { start: at(9), end: at(13) },
    { start: at(19), end: at(20) },
  ];

  it.each([
    ['exactly an interval', times(at(9), at(13))],
    ['inside an interval', times(at(10), at(11))],
    ['across intervals that touch', times(at(12), at(14))],
  ])('accepts times %s', (_label, value) => {
    expect(fitsWorkingHours(value, day)).toBe(true);
  });

  it.each([
    ['starting before work', times(at(8, 30), at(9, 30))],
    ['ending after work', times(at(17, 30), at(18, 30))],
    ['across a break', times(at(17), at(19, 30))],
    ['within a break', times(at(18), at(19))],
  ])('rejects times %s', (_label, value) => {
    expect(fitsWorkingHours(value, day)).toBe(false);
  });

  it('rejects any time on a day off', () => {
    expect(fitsWorkingHours(times(at(10), at(11)), [])).toBe(false);
  });
});
