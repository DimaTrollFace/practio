import { describe, expect, it } from 'vitest';
import { buildHeatmap } from './build-heatmap';

describe('buildHeatmap', () => {
  it('shows a typical day and every weekday when there is no data', () => {
    const heatmap = buildHeatmap([]);

    expect(heatmap.hours).toEqual([8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]);
    expect(heatmap.rows.map(({ dayOfWeek }) => dayOfWeek)).toEqual([
      1, 2, 3, 4, 5, 6, 7,
    ]);
    expect(heatmap.max).toBe(0);
    expect(
      heatmap.rows.every(({ cells }) =>
        cells.every(({ level }) => level === 0),
      ),
    ).toBe(true);
  });

  it('widens the hours to fit early and late appointments', () => {
    const heatmap = buildHeatmap([
      { dayOfWeek: 1, hour: 7, count: 1 },
      { dayOfWeek: 2, hour: 20, count: 1 },
    ]);

    expect(heatmap.hours[0]).toBe(7);
    expect(heatmap.hours.at(-1)).toBe(20);
  });

  it('places counts in their cell and scales levels to the busiest cell', () => {
    const heatmap = buildHeatmap([
      { dayOfWeek: 1, hour: 9, count: 10 },
      { dayOfWeek: 3, hour: 14, count: 1 },
      { dayOfWeek: 3, hour: 15, count: 5 },
    ]);
    const monday = heatmap.rows[0].cells.find(({ hour }) => hour === 9);
    const wednesday = heatmap.rows[2].cells.filter(
      ({ hour }) => hour === 14 || hour === 15,
    );

    expect(heatmap.max).toBe(10);
    expect(monday).toEqual({ hour: 9, count: 10, level: 5 });
    expect(wednesday).toEqual([
      { hour: 14, count: 1, level: 1 },
      { hour: 15, count: 5, level: 3 },
    ]);
  });
});
