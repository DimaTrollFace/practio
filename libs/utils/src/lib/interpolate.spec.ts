import { describe, expect, it } from 'vitest';
import { interpolate } from './interpolate.js';

describe('interpolate', () => {
  it('returns the end values at the end points', () => {
    expect(interpolate({ x: 0, x0: 0, y0: 25, x1: 100, y1: 5 })).toBe(25);
    expect(interpolate({ x: 100, x0: 0, y0: 25, x1: 100, y1: 5 })).toBe(5);
  });

  it('reads the line between the points', () => {
    expect(interpolate({ x: 5, x0: 0, y0: 10, x1: 10, y1: 20 })).toBe(15);
    expect(interpolate({ x: 50, x0: 0, y0: 25, x1: 100, y1: 5 })).toBe(15);
  });

  it('extrapolates outside the points', () => {
    expect(interpolate({ x: 20, x0: 0, y0: 10, x1: 10, y1: 20 })).toBe(30);
    expect(interpolate({ x: -10, x0: 0, y0: 10, x1: 10, y1: 20 })).toBe(0);
  });

  it('rejects equal x0 and x1', () => {
    expect(() => interpolate({ x: 1, x0: 2, y0: 0, x1: 2, y1: 5 })).toThrow(
      RangeError,
    );
  });
});
