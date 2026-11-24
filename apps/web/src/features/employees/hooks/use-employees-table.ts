import { useTable } from '@tanstack/react-table';
import { useServerSorting } from '@/shared/hooks/list-state';
import { EMPLOYEE_SORT_FIELDS } from '@/entities/employee';
import { employeesTableFeatures } from '../constants/employees-table-features';
import type { Employee } from '@/entities/employee';
import {
  EMPLOYEE_ACTIONS_COLUMN,
  useEmployeesColumns,
} from './use-employees-columns';

export function useEmployeesTable(employees: Employee[]) {
  const columns = useEmployeesColumns();
  const { sorting, onSortingChange } = useServerSorting(EMPLOYEE_SORT_FIELDS);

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
