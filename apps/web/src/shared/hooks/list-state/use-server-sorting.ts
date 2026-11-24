import {
  functionalUpdate,
  type OnChangeFn,
  type SortingState,
} from '@tanstack/react-table';
import { useCallback, useMemo } from 'react';
import { useListStateContext } from './list-state-context';
import { toApiSort } from './sort';

/**
 * Sorting for a table whose rows the server sorts. The table only shows the
 * list-state order in its headers and writes header clicks back to list-state,
 * which re-queries the API.
 *
 * `fields` are the fields the API sorts by; pass a module-level constant.
 */
export function useServerSorting<F extends string>(fields: readonly F[]) {
  const { state, setOrder } = useListStateContext();
  const { orderBy, order } = toApiSort({ orderBy: state.orderBy, fields });

  const sorting = useMemo<SortingState>(
    () => (orderBy ? [{ id: orderBy, desc: order === 'desc' }] : []),
    [orderBy, order],
  );

  const onSortingChange = useCallback<OnChangeFn<SortingState>>(
    (updater) => {
      const [next] = functionalUpdate(updater, sorting);
      if (!next) {
        setOrder({ field: orderBy ?? '', order: null });
        return;
      }

      const order = next.desc ? 'desc' : 'asc';
      setOrder({ field: next.id, order });
    },
    [setOrder, sorting, orderBy],
  );

  return { sorting, onSortingChange };
}
