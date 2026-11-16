import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { ListStateProvider, useListStateContext } from './list-state-context';
import { useListState } from './use-list-state';
import type { UseListStateOptions } from './types';

type Filters = { search: string; status: string };

const options: UseListStateOptions<Filters> = {
  filters: { search: '', status: 'all' },
  pagination: { take: 10 },
  orderBy: { field: 'name', order: 'asc' },
};

describe('useListState', () => {
  it('starts on page 1 with the given filters and order', () => {
    const { result } = renderHook(() => useListState(options));

    expect(result.current.state).toEqual({
      filters: { search: '', status: 'all' },
      pagination: { page: 1, take: 10 },
      orderBy: { field: 'name', order: 'asc' },
    });
    expect(result.current.hasFilters).toBe(false);
  });

  it('reports filters and resets them to the defaults', () => {
    const { result } = renderHook(() =>
      useListState({ ...options, defaultFilters: { status: 'active' } }),
    );

    act(() => result.current.setFilters({ search: 'ann' }));
    expect(result.current.hasFilters).toBe(true);

    act(() => result.current.resetFilters());
    expect(result.current.state.filters).toEqual({
      search: 'ann',
      status: 'active',
    });
  });

  it('ignores default filter keys that are not in filters', () => {
    const { result } = renderHook(() =>
      useListState({
        ...options,
        defaultFilters: { search: '', status: 'all', extra: 1 } as never,
      }),
    );

    expect(result.current.hasFilters).toBe(false);
  });

  it('falls back to the default order when another column is cleared', () => {
    const { result } = renderHook(() => useListState(options));

    act(() => result.current.setOrder({ field: 'age', order: null }));
    expect(result.current.state.orderBy).toEqual({
      field: 'name',
      order: 'asc',
    });

    act(() => result.current.setOrder({ field: 'name', order: null }));
    expect(result.current.state.orderBy).toEqual({
      field: 'name',
      order: null,
    });
  });

  it('keeps the same result object between renders without changes', () => {
    const { result, rerender } = renderHook(() => useListState(options));
    const first = result.current;

    rerender();
    expect(result.current).toBe(first);
  });
});

describe('useListStateContext', () => {
  it('returns the provided list state', () => {
    const { result: listState } = renderHook(() => useListState(options));
    const wrapper = ({ children }: { children: ReactNode }) => (
      <ListStateProvider value={listState.current}>
        {children}
      </ListStateProvider>
    );

    const { result } = renderHook(() => useListStateContext<Filters>(), {
      wrapper,
    });

    expect(result.current).toBe(listState.current);
  });

  it('throws without a provider', () => {
    expect(() => renderHook(() => useListStateContext())).toThrow(
      'useListStateContext must be used inside ListStateProvider',
    );
  });
});
