import { describe, expect, it } from 'vitest';
import {
  checkIsRangeWithin,
  mergeTouchingRanges,
  checkIsTimeRangeOverlapping,
} from './time-range.js';

describe('checkIsTimeRangeOverlapping', () => {
  it('is true when the ranges share minutes', () => {
    expect(
      checkIsTimeRangeOverlapping(
        { start: 540, end: 780 },
        { start: 720, end: 1080 },
      ),
    ).toBe(true);
    expect(
      checkIsTimeRangeOverlapping(
        { start: 540, end: 1080 },
        { start: 600, end: 660 },
      ),
    ).toBe(true);
  });

  it('is false when the ranges only touch or are apart', () => {
    expect(
      checkIsTimeRangeOverlapping(
        { start: 540, end: 780 },
        { start: 780, end: 1080 },
      ),
    ).toBe(false);
    expect(
      checkIsTimeRangeOverlapping(
        { start: 540, end: 600 },
        { start: 660, end: 720 },
      ),
    ).toBe(false);
  });
});

describe('mergeTouchingRanges', () => {
  it('joins ranges that touch or overlap and sorts them', () => {
    expect(
      mergeTouchingRanges([
        { start: 900, end: 1000 },
        { start: 780, end: 1080 },
        { start: 540, end: 780 },
      ]),
    ).toEqual([{ start: 540, end: 1080 }]);
  });

  it('keeps ranges apart when there is a gap', () => {
    expect(
      mergeTouchingRanges([
        { start: 840, end: 1080 },
        { start: 540, end: 780 },
      ]),
    ).toEqual([
      { start: 540, end: 780 },
      { start: 840, end: 1080 },
    ]);
  });

  it('does not change the given ranges', () => {
    const ranges = [
      { start: 540, end: 780 },
      { start: 780, end: 1080 },
    ];
    mergeTouchingRanges(ranges);

    expect(ranges[0]).toEqual({ start: 540, end: 780 });
  });
});

describe('checkIsRangeWithin', () => {
  const day = [
    { start: 540, end: 780 },
    { start: 780, end: 1080 },
  ];

  it('holds a range across touching ranges', () => {
    expect(checkIsRangeWithin({ start: 720, end: 840 }, day)).toBe(true);
  });

  it('counts the edges as inside', () => {
    expect(checkIsRangeWithin({ start: 540, end: 1080 }, day)).toBe(true);
  });

  it('refuses a range across a gap or past an edge', () => {
    const split = [
      { start: 540, end: 780 },
      { start: 840, end: 1080 },
    ];

    expect(checkIsRangeWithin({ start: 720, end: 870 }, split)).toBe(false);
    expect(checkIsRangeWithin({ start: 1050, end: 1110 }, day)).toBe(false);
  });

  it('refuses everything with no ranges', () => {
    expect(checkIsRangeWithin({ start: 600, end: 660 }, [])).toBe(false);
  });
});
