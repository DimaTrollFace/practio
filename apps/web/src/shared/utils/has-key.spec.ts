import { describe, expect, it } from 'vitest';
import { hasKey } from './has-key';

describe('hasKey', () => {
  it('is true for an object with the key', () => {
    expect(hasKey({ code: 'x' }, 'code')).toBe(true);
    expect(hasKey({ code: undefined }, 'code')).toBe(true);
  });

  it('is false for an object without the key', () => {
    expect(hasKey({ other: 1 }, 'code')).toBe(false);
  });

  it('is false for null and non-objects', () => {
    expect(hasKey(null, 'code')).toBe(false);
    expect(hasKey(undefined, 'code')).toBe(false);
    expect(hasKey('code', 'code')).toBe(false);
    expect(hasKey(1, 'code')).toBe(false);
  });
});
