import { useTable } from '@tanstack/react-table';
import { employeesTableFeatures } from '../model/employees-table-features';
import type { Employee } from '../types/employee';
import {
  EMPLOYEE_ACTIONS_COLUMN,
  useEmployeesColumns,
} from './use-employees-columns';

export function useEmployeesTable(employees: Employee[]) {
  const columns = useEmployeesColumns();

  return useTable({
    features: employeesTableFeatures,
    columns,
    data: employees,
    getRowId: (employee) => employee.id,
    initialState: {
      columnPinning: { start: [], end: [EMPLOYEE_ACTIONS_COLUMN] },
    },
  });
}
