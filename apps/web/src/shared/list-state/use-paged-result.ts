import { useEffect } from 'react';
import { useListStateContext } from './list-state-context';

/** One page of a paged list, as the API returns it. */
export interface PagedData<T> {
  items: T[];
  total: number;
}

export interface UsePagedResultArgs<T> {
  /** The query's data; it keeps the previous page while the next one loads. */
  data: PagedData<T> | undefined;
  isFetching: boolean;
}

export interface UsePagedResultReturn<T> {
  items: T[];
  total: number;
  /** True once loading is done and the list has no rows. */
  isEmpty: boolean;
}

// One shared fallback, so a missing page doesn't hand the table a new array
// on every render.
const EMPTY: never[] = [];

/** The rows, total and empty state of the current page of a paged list. */
export function usePagedResult<T>({
  data,
  isFetching,
}: UsePagedResultArgs<T>): UsePagedResultReturn<T> {
  const { state, setPagination } = useListStateContext();
  const { page, take } = state.pagination;
  const items = data?.items ?? EMPTY;
  const total = data?.total ?? 0;
  const isEmpty = !isFetching && total === 0;
  const lastPage = Math.max(1, Math.ceil(total / take));

  // Deleting the only row on the last page leaves the page past the end:
  // move to the new last page instead of showing an empty table.
  useEffect(() => {
    // The total is only known once a page has loaded.
    if (isFetching || !data) return;
    if (page <= lastPage) return;

    setPagination({ page: lastPage });
  }, [isFetching, data, page, lastPage, setPagination]);

  return { items, total, isEmpty };
}
