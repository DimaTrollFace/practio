import { describe, expect, it } from 'vitest';
import { startsBefore } from './clinic-moment.js';

const now = { date: '2026-11-24', minutes: 600 };

describe('startsBefore', () => {
  it('is true on an earlier date, whatever the time', () => {
    expect(startsBefore({ at: { date: '2026-11-23', start: 1200 }, now })).toBe(
      true,
    );
  });

  it('is false on a later date, whatever the time', () => {
    expect(startsBefore({ at: { date: '2026-11-25', start: 0 }, now })).toBe(
      false,
    );
  });

  it('compares minutes on the same date; now itself is not before', () => {
    expect(startsBefore({ at: { date: now.date, start: 599 }, now })).toBe(
      true,
    );
    expect(startsBefore({ at: { date: now.date, start: 600 }, now })).toBe(
      false,
    );
  });
});
