import { useTable } from '@tanstack/react-table';
import { DataTable } from '@/shared/ui';
import {
  EMPLOYEE_ACTIONS_COLUMN,
  useEmployeesColumns,
} from '../hooks/use-employees-columns';
import { employeesTableFeatures } from '../model/employees-table-features';
import type { Employee } from '../types/employee';

export interface EmployeesTableProps {
  employees: Employee[];
}

export function EmployeesTable({ employees }: EmployeesTableProps) {
  const columns = useEmployeesColumns();

  const table = useTable({
    features: employeesTableFeatures,
    columns,
    data: employees,
    getRowId: (employee) => employee.id,
    initialState: {
      columnPinning: { start: [], end: [EMPLOYEE_ACTIONS_COLUMN] },
    },
  });

  return <DataTable table={table} />;
}
