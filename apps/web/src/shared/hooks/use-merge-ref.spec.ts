import { describe, expect, it, vi } from 'vitest';
import { useMergeRef } from './use-merge-ref';

describe('useMergeRef', () => {
  it('writes the instance into callback refs and object refs, skipping empty ones', () => {
    const callback = vi.fn();
    const objectRef = { current: null as HTMLInputElement | null };
    const instance = document.createElement('input');

    useMergeRef(callback, objectRef, null, undefined)(instance);

    expect(callback).toHaveBeenCalledWith(instance);
    expect(objectRef.current).toBe(instance);
  });

  it('clears every ref when the instance goes away', () => {
    const callback = vi.fn();
    const objectRef = {
      current: document.createElement('input') as HTMLInputElement | null,
    };

    useMergeRef(callback, objectRef)(undefined);

    expect(callback).toHaveBeenCalledWith(null);
    expect(objectRef.current).toBeNull();
  });
});
