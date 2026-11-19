import { describe, expect, it } from 'vitest';
import { timeRangesOverlap } from './time-range.js';

describe('timeRangesOverlap', () => {
  it('is true when the ranges share minutes', () => {
    expect(
      timeRangesOverlap({ start: 540, end: 780 }, { start: 720, end: 1080 }),
    ).toBe(true);
    expect(
      timeRangesOverlap({ start: 540, end: 1080 }, { start: 600, end: 660 }),
    ).toBe(true);
  });

  it('is false when the ranges only touch or are apart', () => {
    expect(
      timeRangesOverlap({ start: 540, end: 780 }, { start: 780, end: 1080 }),
    ).toBe(false);
    expect(
      timeRangesOverlap({ start: 540, end: 600 }, { start: 660, end: 720 }),
    ).toBe(false);
  });
});
