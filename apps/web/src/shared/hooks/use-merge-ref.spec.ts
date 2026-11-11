import { describe, expect, it, vi } from 'vitest';
import { mergeRef } from './use-merge-ref';

describe('mergeRef', () => {
  it('writes the instance into callback refs and object refs', () => {
    const callback = vi.fn();
    const objectRef = { current: null as HTMLInputElement | null };
    const instance = document.createElement('input');

    mergeRef(callback, objectRef, null)(instance);

    expect(callback).toHaveBeenCalledWith(instance);
    expect(objectRef.current).toBe(instance);
  });

  it('clears object refs when the instance goes away', () => {
    const objectRef = {
      current: document.createElement('input') as HTMLInputElement | null,
    };

    mergeRef(objectRef)(null);

    expect(objectRef.current).toBeNull();
  });
});
