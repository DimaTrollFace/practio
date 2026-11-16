import { DataTable } from '@/shared/ui';
import { useEmployeesTable } from '../hooks/use-employees-table';
import type { Employee } from '../types/employee';

interface Props {
  /** The current page of employees; paging happens outside the table. */
  employees: Employee[];
}

// Table layout for wide screens.
export function EmployeesDesktopView({ employees }: Props) {
  const table = useEmployeesTable(employees);

  return <DataTable table={table} />;
}
