import { describe, expect, it } from 'vitest';
import { getPageCount, getPageOffset, getPageRange } from './pagination.js';

describe('getPageCount', () => {
  it('rounds a partial last page up', () => {
    expect(getPageCount({ count: 21, take: 10 })).toBe(3);
    expect(getPageCount({ count: 20, take: 10 })).toBe(2);
  });

  it('is 0 when there are no items or the page size is not positive', () => {
    expect(getPageCount({ count: 0, take: 10 })).toBe(0);
    expect(getPageCount({ count: 5, take: 0 })).toBe(0);
  });
});

describe('getPageOffset', () => {
  it('counts the items before the page', () => {
    expect(getPageOffset({ page: 1, take: 10 })).toBe(0);
    expect(getPageOffset({ page: 3, take: 25 })).toBe(50);
  });

  it('never goes below 0', () => {
    expect(getPageOffset({ page: 0, take: 10 })).toBe(0);
  });
});

describe('getPageRange', () => {
  it('returns the first and last item of a full page', () => {
    expect(getPageRange({ page: 2, take: 10, count: 42 })).toEqual({
      from: 11,
      to: 20,
    });
  });

  it('stops at the total on the last page', () => {
    expect(getPageRange({ page: 3, take: 10, count: 25 })).toEqual({
      from: 21,
      to: 25,
    });
  });

  it('covers everything when it fits on one page', () => {
    expect(getPageRange({ page: 1, take: 25, count: 8 })).toEqual({
      from: 1,
      to: 8,
    });
  });

  it('is empty when there are no items or the page is past the end', () => {
    expect(getPageRange({ page: 1, take: 10, count: 0 })).toEqual({
      from: 0,
      to: 0,
    });
    expect(getPageRange({ page: 4, take: 10, count: 25 })).toEqual({
      from: 0,
      to: 0,
    });
  });

  // Agrees with getPageCount, which gives 0 pages for such a size.
  it('is empty when the page size is not positive', () => {
    expect(getPageRange({ page: 1, take: 0, count: 5 })).toEqual({
      from: 0,
      to: 0,
    });
  });
});
