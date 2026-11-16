import { useTable } from '@tanstack/react-table';
import { DEFAULT_PAGE_SIZE_OPTIONS } from '@/shared/ui';
import { employeesTableFeatures } from '../model/employees-table-features';
import type { Employee } from '../types/employee';
import {
  EMPLOYEE_ACTIONS_COLUMN,
  useEmployeesColumns,
} from './use-employees-columns';

// One table instance shared by the view and the pagination segment.
export function useEmployeesTable(employees: Employee[]) {
  const columns = useEmployeesColumns();

  return useTable({
    features: employeesTableFeatures,
    columns,
    data: employees,
    getRowId: (employee) => employee.id,
    initialState: {
      columnPinning: { start: [], end: [EMPLOYEE_ACTIONS_COLUMN] },
      pagination: { pageIndex: 0, pageSize: DEFAULT_PAGE_SIZE_OPTIONS[0] },
    },
  });
}
