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
  /** The last request failed; the page shows an error, not an empty list. */
  isError: boolean;
}

export interface UsePagedResultReturn<T> {
  items: T[];
  total: number;
  /** True once loading succeeded and the list has no rows. */
  isEmpty: boolean;
}

// One shared fallback, so a missing page doesn't hand the table a new array
// on every render.
const EMPTY: never[] = [];

/** The rows, total and empty state of the current page of a paged list. */
export function usePagedResult<T>({
  data,
  isFetching,
  isError,
}: UsePagedResultArgs<T>): UsePagedResultReturn<T> {
  const { state, setPagination } = useListStateContext();
  const { page, take } = state.pagination;
  const items = data?.items ?? EMPTY;
  const total = data?.total ?? 0;
  const isEmpty = !isFetching && !isError && total === 0;
  const lastPage = Math.max(1, Math.ceil(total / take));

  // Deleting the only row on the last page leaves the page past the end:
  // move to the new last page instead of showing an empty table.
  useEffect(() => {
    // The total is only known once a page has loaded; after a failure, `data`
    // is an older page, so its total can't be trusted.
    const hasFreshTotal = !isFetching && !isError && data !== undefined;
    if (!hasFreshTotal) return;
    if (page <= lastPage) return;

    setPagination({ page: lastPage });
  }, [isFetching, isError, data, page, lastPage, setPagination]);

  return { items, total, isEmpty };
}
