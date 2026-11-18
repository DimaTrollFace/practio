import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useOpen } from './use-open';

describe('useOpen', () => {
  it('starts closed by default', () => {
    const { result } = renderHook(() => useOpen());

    expect(result.current.isOpen).toBe(false);
  });

  it('starts with the given value', () => {
    const { result } = renderHook(() => useOpen(true));

    expect(result.current.isOpen).toBe(true);
  });

  it('opens, closes and toggles', () => {
    const { result } = renderHook(() => useOpen());

    act(() => result.current.onOpen());
    expect(result.current.isOpen).toBe(true);

    act(() => result.current.onClose());
    expect(result.current.isOpen).toBe(false);

    act(() => result.current.onToggle());
    expect(result.current.isOpen).toBe(true);

    act(() => result.current.onToggle());
    expect(result.current.isOpen).toBe(false);
  });

  it('keeps the handlers stable across renders', () => {
    const { result, rerender } = renderHook(() => useOpen());
    const first = result.current;

    act(() => result.current.onToggle());
    rerender();

    expect(result.current.onOpen).toBe(first.onOpen);
    expect(result.current.onClose).toBe(first.onClose);
    expect(result.current.onToggle).toBe(first.onToggle);
  });
});
