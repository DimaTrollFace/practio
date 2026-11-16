import { describe, expect, it } from 'vitest';
import { mergeSx } from './merge-sx';

describe('mergeSx', () => {
  it('flattens objects, functions and arrays into one array in order', () => {
    const fn = () => ({ color: 'red' });

    expect(mergeSx({ m: 1 }, [{ p: 1 }, fn], { m: 2 })).toEqual([
      { m: 1 },
      { p: 1 },
      fn,
      { m: 2 },
    ]);
  });

  it('skips empty values', () => {
    expect(mergeSx(undefined, null, false, { m: 1 })).toEqual([{ m: 1 }]);
  });
});
