import { afterEach, describe, expect, it, vi } from 'vitest';
import { composeAsyncFunctions, composeFunctions } from './compose.js';

describe('composeFunctions', () => {
  it('calls primary then extras with the same args and returns primary result', () => {
    const calls: string[] = [];
    const primary = vi.fn((a: number, b: number) => {
      calls.push('primary');
      return a + b;
    });
    const extra = vi.fn(() => calls.push('extra'));

    const result = composeFunctions(primary, extra)(1, 2);

    expect(result).toBe(3);
    expect(calls).toEqual(['primary', 'extra']);
    expect(extra).toHaveBeenCalledWith(1, 2);
  });

  it('skips undefined functions', () => {
    const extra = vi.fn();

    composeFunctions(() => 1, undefined, extra)();

    expect(extra).toHaveBeenCalledTimes(1);
  });
});

describe('composeAsyncFunctions', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('awaits primary, runs extras in order and returns primary result', async () => {
    const calls: string[] = [];
    const primary = async (value: string) => {
      calls.push('primary');
      return value.toUpperCase();
    };
    const first = async () => {
      calls.push('first');
    };
    const second = () => {
      calls.push('second');
    };

    const result = await composeAsyncFunctions(
      primary,
      first,
      undefined,
      second,
    )('ok');

    expect(result).toBe('OK');
    expect(calls).toEqual(['primary', 'first', 'second']);
  });

  it('logs a failing extra and keeps running the rest', async () => {
    const error = new Error('boom');
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    const next = vi.fn();

    const result = await composeAsyncFunctions(
      () => 'done',
      () => Promise.reject(error),
      next,
    )();

    expect(result).toBe('done');
    expect(consoleError).toHaveBeenCalledWith(error);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('propagates a failing primary', async () => {
    const extra = vi.fn();

    await expect(
      composeAsyncFunctions(
        () => Promise.reject(new Error('primary')),
        extra,
      )(),
    ).rejects.toThrow('primary');
    expect(extra).not.toHaveBeenCalled();
  });
});
