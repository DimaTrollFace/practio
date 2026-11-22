import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { ListStateProvider, useListStateContext } from './list-state-context';
import type { ListOrder } from './types';
import { useListState } from './use-list-state';
import { useServerSorting } from './use-server-sorting';

const fields = ['name', 'createdAt'] as const;

function renderSorting(orderBy: ListOrder | null) {
  function Wrapper({ children }: { children: ReactNode }) {
    const value = useListState({
      filters: {},
      pagination: { take: 10 },
      orderBy,
    });
    return <ListStateProvider value={value}>{children}</ListStateProvider>;
  }

  return renderHook(
    () => ({
      ...useServerSorting(fields),
      orderBy: useListStateContext().state.orderBy,
    }),
    { wrapper: Wrapper },
  );
}

describe('useServerSorting', () => {
  it('shows the list order in the table', () => {
    const { result } = renderSorting({ field: 'createdAt', order: 'desc' });

    expect(result.current.sorting).toEqual([{ id: 'createdAt', desc: true }]);
  });

  it('shows no sort for a field the API cannot sort by', () => {
    const { result } = renderSorting({ field: 'phone', order: 'asc' });

    expect(result.current.sorting).toEqual([]);
  });

  it('writes a header click back to the list order', () => {
    const { result } = renderSorting(null);

    act(() => result.current.onSortingChange([{ id: 'name', desc: false }]));

    expect(result.current.orderBy).toEqual({ field: 'name', order: 'asc' });
    expect(result.current.sorting).toEqual([{ id: 'name', desc: false }]);
  });

  it('clears the direction when the table drops the sort', () => {
    const { result } = renderSorting({ field: 'name', order: 'asc' });

    act(() => result.current.onSortingChange(() => []));

    expect(result.current.orderBy).toEqual({ field: 'name', order: null });
    expect(result.current.sorting).toEqual([]);
  });
});
