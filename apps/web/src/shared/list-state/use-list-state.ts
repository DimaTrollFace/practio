import isEqual from 'lodash/isEqual';
import pick from 'lodash/pick';
import { useCallback, useMemo, useReducer, useState } from 'react';
import { listStateReducer } from './list-state-reducer';
import type {
  ListOrder,
  ListPagination,
  ListState,
  UseListStateOptions,
  UseListStateReturn,
} from './types';

const initState = <F>(options: UseListStateOptions<F>): ListState<F> => ({
  filters: { ...options.filters },
  pagination: { page: 1, ...options.pagination },
  orderBy: options.orderBy ?? null,
});

/** Filters, pagination and sort order of a list page. Options are read once. */
export const useListState = <F extends object>(
  options: UseListStateOptions<F>,
): UseListStateReturn<F> => {
  const [initial] = useState(() => {
    const keys = Object.keys(options.filters);
    // Only keys that exist in `filters` count, so extra defaults don't break `hasFilters`.
    const defaultFilters = pick(
      options.defaultFilters ?? options.filters,
      keys,
    ) as Partial<F>;

    return { defaultFilters, orderBy: options.orderBy ?? null };
  });

  const [state, dispatch] = useReducer(
    listStateReducer<F>,
    options,
    initState<F>,
  );

  const setFilters = useCallback((filters: Partial<F>) => {
    dispatch({ type: 'filtersSet', payload: filters });
  }, []);

  const resetFilters = useCallback(() => {
    dispatch({ type: 'filtersSet', payload: initial.defaultFilters });
  }, [initial]);

  const setPagination = useCallback((pagination: Partial<ListPagination>) => {
    dispatch({ type: 'paginationSet', payload: pagination });
  }, []);

  const setOrder = useCallback(
    (order: ListOrder) => {
      // Clearing the sort on another column falls back to the default order.
      const isClearingNonDefault =
        order.order === null &&
        initial.orderBy !== null &&
        order.field !== initial.orderBy.field;

      dispatch({
        type: 'orderSet',
        payload: isClearingNonDefault ? initial.orderBy : order,
      });
    },
    [initial],
  );

  const hasFilters = useMemo(
    () => !isEqual(state.filters, initial.defaultFilters),
    [state.filters, initial],
  );

  return useMemo(
    () => ({
      state,
      setFilters,
      resetFilters,
      setPagination,
      setOrder,
      hasFilters,
    }),
    [state, setFilters, resetFilters, setPagination, setOrder, hasFilters],
  );
};
