import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { ListStateProvider, useListStateContext } from './list-state-context';
import { useListState } from './use-list-state';
import { type PagedData, usePagedResult } from './use-paged-result';

interface HookProps {
  data: PagedData<string> | undefined;
  isFetching: boolean;
  isError?: boolean;
}

function renderPagedResult(page: number, initialProps: HookProps) {
  function Wrapper({ children }: { children: ReactNode }) {
    const value = useListState({
      filters: {},
      pagination: { page, take: 10 },
    });
    return <ListStateProvider value={value}>{children}</ListStateProvider>;
  }

  return renderHook(
    (props: HookProps) => ({
      result: usePagedResult({ isError: false, ...props }),
      page: useListStateContext().state.pagination.page,
    }),
    { wrapper: Wrapper, initialProps },
  );
}

describe('usePagedResult', () => {
  it('returns no rows until the first page arrives', () => {
    const { result, rerender } = renderPagedResult(1, {
      data: undefined,
      isFetching: true,
    });

    expect(result.current.result).toEqual({
      items: [],
      total: 0,
      isEmpty: false,
    });
    const items = result.current.result.items;

    rerender({ data: undefined, isFetching: true });
    // The same fallback array, so the table keeps its data.
    expect(result.current.result.items).toBe(items);

    rerender({ data: { items: [], total: 0 }, isFetching: false });
    expect(result.current.result.isEmpty).toBe(true);
  });

  it('returns the rows and total of the loaded page', () => {
    const { result } = renderPagedResult(1, {
      data: { items: ['a', 'b'], total: 12 },
      isFetching: false,
    });

    expect(result.current.result).toEqual({
      items: ['a', 'b'],
      total: 12,
      isEmpty: false,
    });
  });

  it('moves to the last page when the current one is past the end', () => {
    const { result } = renderPagedResult(3, {
      data: { items: [], total: 15 },
      isFetching: false,
    });

    expect(result.current.page).toBe(2);
  });

  it('waits for the fetch to finish before moving', () => {
    const { result, rerender } = renderPagedResult(3, {
      data: { items: [], total: 15 },
      isFetching: true,
    });

    expect(result.current.page).toBe(3);

    rerender({ data: { items: [], total: 15 }, isFetching: false });
    expect(result.current.page).toBe(2);
  });

  it('stays on a page that is in range', () => {
    const { result } = renderPagedResult(2, {
      data: { items: ['k'], total: 11 },
      isFetching: false,
    });

    expect(result.current.page).toBe(2);
  });

  it('is not empty when the request failed', () => {
    const { result } = renderPagedResult(1, {
      data: undefined,
      isFetching: false,
      isError: true,
    });

    expect(result.current.result.isEmpty).toBe(false);
  });

  it('stays on the page when the request failed', () => {
    // RTK Query keeps the last good page in `data` after a failure.
    const { result } = renderPagedResult(3, {
      data: { items: [], total: 15 },
      isFetching: false,
      isError: true,
    });

    expect(result.current.page).toBe(3);
  });
});
