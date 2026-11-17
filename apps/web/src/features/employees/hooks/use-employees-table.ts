import {
  functionalUpdate,
  type OnChangeFn,
  type SortingState,
  useTable,
} from '@tanstack/react-table';
import { useCallback, useMemo } from 'react';
import { useListStateContext } from '@/shared/list-state';
import {
  type EmployeesListFilters,
  toEmployeesSort,
} from '../model/employees-list-params';
import { employeesTableFeatures } from '../model/employees-table-features';
import type { Employee } from '../types/employee';
import {
  EMPLOYEE_ACTIONS_COLUMN,
  useEmployeesColumns,
} from './use-employees-columns';

// The server sorts. The table only shows the list-state order in the headers
// and writes header clicks back to list-state, which re-queries the API.
function useServerSorting() {
  const { state, setOrder } = useListStateContext<EmployeesListFilters>();
  const { orderBy, order } = toEmployeesSort(state.orderBy);

  const sorting = useMemo<SortingState>(
    () => (orderBy ? [{ id: orderBy, desc: order === 'desc' }] : []),
    [orderBy, order],
  );

  const onSortingChange = useCallback<OnChangeFn<SortingState>>(
    (updater) => {
      const [next] = functionalUpdate(updater, sorting);
      setOrder(
        next
          ? { field: next.id, order: next.desc ? 'desc' : 'asc' }
          : { field: orderBy ?? '', order: null },
      );
    },
    [setOrder, sorting, orderBy],
  );

  return { sorting, onSortingChange };
}

export function useEmployeesTable(employees: Employee[]) {
  const columns = useEmployeesColumns();
  const { sorting, onSortingChange } = useServerSorting();

  return useTable({
    features: employeesTableFeatures,
    columns,
    data: employees,
    getRowId: (employee) => employee.id,
    // Rows arrive sorted from the API; never re-sort them here.
    manualSorting: true,
    state: { sorting },
    onSortingChange,
    initialState: {
      columnPinning: { start: [], end: [EMPLOYEE_ACTIONS_COLUMN] },
    },
  });
}
