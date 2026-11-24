import { parseTime } from '@practio/dates';
import { describe, expect, it } from 'vitest';
import {
  calculateColumnWidth,
  calculateEventRect,
  distanceToMinutes,
  makeIntervals,
} from './geometry';
import { SINGLE_LANE } from './layout';

describe('makeIntervals', () => {
  const start = parseTime('09:00');
  const end = parseTime('10:30');

  it('splits the range into back-to-back steps', () => {
    expect(makeIntervals({ start, end, step: 30 })).toEqual([
      { start: parseTime('09:00'), end: parseTime('09:30') },
      { start: parseTime('09:30'), end: parseTime('10:00') },
      { start: parseTime('10:00'), end: parseTime('10:30') },
    ]);
  });

  it('accepts start and end in either order', () => {
    expect(makeIntervals({ start: end, end: start, step: 30 })).toEqual(
      makeIntervals({ start, end, step: 30 }),
    );
  });

  it('keeps a last step that runs past the end', () => {
    expect(makeIntervals({ start, end, step: 60 })).toHaveLength(2);
  });

  it('stops at the end of the day', () => {
    const rows = makeIntervals({
      start: parseTime('23:00'),
      end: 24 * 60 + 60,
      step: 45,
    });

    expect(rows).toEqual([
      { start: parseTime('23:00'), end: parseTime('23:45') },
      { start: parseTime('23:45'), end: 24 * 60 },
    ]);
  });

  it('rejects a step that is not positive', () => {
    expect(() => makeIntervals({ start, end, step: 0 })).toThrow(RangeError);
  });
});

describe('distanceToMinutes', () => {
  const scale = { step: 30, intervalHeight: 50 };

  it('snaps pixels to whole rows', () => {
    expect(distanceToMinutes(74, scale)).toBe(30);
    expect(distanceToMinutes(76, scale)).toBe(60);
    expect(distanceToMinutes(-26, scale)).toBe(-30);
  });
});

describe('calculateEventRect', () => {
  const options = {
    gridStart: parseTime('09:00'),
    columnIndex: 2,
    columnWidth: 120,
    lane: SINGLE_LANE,
    step: 30,
    intervalHeight: 50,
  };

  it('places an event at the grid start in the first row', () => {
    const rect = calculateEventRect({
      ...options,
      event: {
        date: '2026-11-19',
        start: parseTime('09:00'),
        end: parseTime('09:30'),
      },
    });

    expect(rect).toEqual({ top: 0, height: 50, left: 240, width: 120 });
  });

  it('places an event on any day by its time of day', () => {
    const rect = calculateEventRect({
      ...options,
      event: {
        date: '2026-11-20',
        start: parseTime('10:00'),
        end: parseTime('11:30'),
      },
    });

    expect(rect).toEqual({ top: 100, height: 150, left: 240, width: 120 });
  });

  it('keeps clock rows on a daylight-saving day', () => {
    // Europe clocks jump 02:00 → 03:00 on 2026-03-29; 03:00 is still 6 rows
    // below midnight, where its label is.
    const rect = calculateEventRect({
      ...options,
      gridStart: 0,
      event: {
        date: '2026-03-29',
        start: parseTime('03:00'),
        end: parseTime('04:00'),
      },
    });

    expect(rect.top).toBe(6 * 50);
    expect(rect.height).toBe(2 * 50);
  });

  it('takes its lane of the column', () => {
    const rect = calculateEventRect({
      ...options,
      lane: { index: 1, count: 3 },
      event: {
        date: '2026-11-19',
        start: parseTime('09:00'),
        end: parseTime('09:30'),
      },
    });

    expect(rect).toEqual({ top: 0, height: 50, left: 280, width: 40 });
  });
});

describe('calculateColumnWidth', () => {
  it('splits the width left after the time column between the columns', () => {
    expect(
      calculateColumnWidth({
        rowWidth: 700,
        intervalWidth: 100,
        columnCount: 3,
      }),
    ).toBe(200);
  });

  it('is 0 without columns or room', () => {
    expect(
      calculateColumnWidth({
        rowWidth: 700,
        intervalWidth: 100,
        columnCount: 0,
      }),
    ).toBe(0);
    expect(
      calculateColumnWidth({
        rowWidth: 50,
        intervalWidth: 100,
        columnCount: 2,
      }),
    ).toBe(0);
  });
});
