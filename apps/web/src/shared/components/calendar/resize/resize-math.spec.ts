import { parseTime } from '@practio/dates';
import { describe, expect, it } from 'vitest';
import { ResizeDirection } from '../calendar-types';
import { rectToInterval, resizeRect } from './resize-math';

const initialRect = { top: 100, left: 0, width: 120, height: 100 };
const options = {
  initialRect,
  intervalHeight: 50,
  gridHeight: 400,
  minHeight: 50,
};

describe('resizeRect', () => {
  it('grows the top edge up, snapped to rows', () => {
    expect(
      resizeRect({
        ...options,
        direction: ResizeDirection.Top,
        pointerDistance: 40,
      }),
    ).toEqual({ ...initialRect, top: 50, height: 150 });
  });

  it('grows and shrinks the bottom edge, snapped to rows', () => {
    expect(
      resizeRect({
        ...options,
        direction: ResizeDirection.Bottom,
        pointerDistance: 60,
      }),
    ).toEqual({ ...initialRect, height: 150 });
    expect(
      resizeRect({
        ...options,
        direction: ResizeDirection.Bottom,
        pointerDistance: -40,
      }),
    ).toEqual({ ...initialRect, height: 50 });
  });

  it('stops at the minimum height however far the pointer goes', () => {
    expect(
      resizeRect({
        ...options,
        direction: ResizeDirection.Bottom,
        pointerDistance: -90,
      }),
    ).toEqual({ ...initialRect, height: 50 });
    expect(
      resizeRect({
        ...options,
        direction: ResizeDirection.Top,
        pointerDistance: -500,
      }),
    ).toEqual({ ...initialRect, top: 150, height: 50 });
  });

  it('stops each edge at the grid however far the pointer goes', () => {
    expect(
      resizeRect({
        ...options,
        direction: ResizeDirection.Top,
        pointerDistance: 150,
      }),
    ).toEqual({ ...initialRect, top: 0, height: 200 });
    expect(
      resizeRect({
        ...options,
        direction: ResizeDirection.Bottom,
        pointerDistance: 250,
      }),
    ).toEqual({ ...initialRect, height: 300 });
  });

  it('stops at whole rows when the event is off the row lines', () => {
    expect(
      resizeRect({
        ...options,
        initialRect: { ...initialRect, top: 75 },
        direction: ResizeDirection.Top,
        pointerDistance: 500,
      }),
    ).toEqual({ ...initialRect, top: 25, height: 150 });
  });

  it('does not shrink an event already shorter than the minimum', () => {
    const short = { ...initialRect, height: 25 };

    expect(
      resizeRect({
        ...options,
        initialRect: short,
        direction: ResizeDirection.Bottom,
        pointerDistance: -100,
      }),
    ).toEqual(short);
  });

  it('lets the bottom edge reach the grid end exactly', () => {
    expect(
      resizeRect({
        ...options,
        direction: ResizeDirection.Bottom,
        pointerDistance: 200,
      }),
    ).toEqual({ ...initialRect, height: 300 });
  });
});

describe('rectToInterval', () => {
  it('moves each edge by the rows its pixels moved, keeping the day', () => {
    expect(
      rectToInterval({
        rect: { ...initialRect, top: 50, height: 200 },
        initialRect,
        initialInterval: {
          date: '2026-11-19',
          start: parseTime('10:00'),
          end: parseTime('11:00'),
        },
        step: 30,
        intervalHeight: 50,
      }),
    ).toEqual({
      date: '2026-11-19',
      start: parseTime('09:30'),
      end: parseTime('11:30'),
    });
  });
});
