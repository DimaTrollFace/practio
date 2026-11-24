import { describe, expect, it } from 'vitest';
import { checkIsStartingBefore } from './clinic-moment.js';

const now = { date: '2026-11-24', minutes: 600 };

describe('checkIsStartingBefore', () => {
  it('is true on an earlier date, whatever the time', () => {
    expect(
      checkIsStartingBefore({ at: { date: '2026-11-23', start: 1200 }, now }),
    ).toBe(true);
  });

  it('is false on a later date, whatever the time', () => {
    expect(
      checkIsStartingBefore({ at: { date: '2026-11-25', start: 0 }, now }),
    ).toBe(false);
  });

  it('compares minutes on the same date; now itself is not before', () => {
    expect(
      checkIsStartingBefore({ at: { date: now.date, start: 599 }, now }),
    ).toBe(true);
    expect(
      checkIsStartingBefore({ at: { date: now.date, start: 600 }, now }),
    ).toBe(false);
  });
});
