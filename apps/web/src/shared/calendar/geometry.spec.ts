import { describe, expect, it } from 'vitest';
import {
  calculateColumnWidth,
  calculateEventRect,
  distanceToMinutes,
  makeIntervals,
  minutesOfDay,
} from './geometry';

describe('minutesOfDay', () => {
  it('reads the time of day on the clocks of the given zone', () => {
    const moment = new Date('2026-11-19T07:30:00Z');

    expect(minutesOfDay(moment, 'Europe/Kyiv')).toBe(9 * 60 + 30);
    expect(minutesOfDay(moment, 'America/New_York')).toBe(2 * 60 + 30);
  });
});

describe('makeIntervals', () => {
  const start = new Date('2026-11-19T09:00:00Z');
  const end = new Date('2026-11-19T10:30:00Z');

  it('splits the range into back-to-back steps', () => {
    expect(makeIntervals({ start, end, step: 30 })).toEqual([
      {
        start: new Date('2026-11-19T09:00:00Z'),
        end: new Date('2026-11-19T09:30:00Z'),
      },
      {
        start: new Date('2026-11-19T09:30:00Z'),
        end: new Date('2026-11-19T10:00:00Z'),
      },
      {
        start: new Date('2026-11-19T10:00:00Z'),
        end: new Date('2026-11-19T10:30:00Z'),
      },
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
    // 09:00 in Kyiv.
    gridStart: new Date('2026-11-19T07:00:00Z'),
    columnIndex: 2,
    columnWidth: 120,
    step: 30,
    intervalHeight: 50,
    timeZone: 'Europe/Kyiv',
  };

  it('places an event at the grid start in the first row', () => {
    const rect = calculateEventRect({
      ...options,
      event: {
        start: new Date('2026-11-19T07:00:00Z'),
        end: new Date('2026-11-19T07:30:00Z'),
      },
    });

    expect(rect).toEqual({ top: 0, height: 50, left: 240, width: 120 });
  });

  it('places an event on another day by its time of day', () => {
    // 10:00–11:30 in Kyiv, a day later than the grid's start.
    const rect = calculateEventRect({
      ...options,
      event: {
        start: new Date('2026-11-20T08:00:00Z'),
        end: new Date('2026-11-20T09:30:00Z'),
      },
    });

    expect(rect).toEqual({ top: 100, height: 150, left: 240, width: 120 });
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
