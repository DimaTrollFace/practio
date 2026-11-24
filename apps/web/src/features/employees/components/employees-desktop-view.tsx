import { DataTable } from '@/shared/components/table';
import { useEmployeesTable } from '../hooks/use-employees-table';
import type { Employee } from '@/entities/employee';

interface Props {
  /** One page of employees, already sorted and paged by the server. */
  employees: Employee[];
}

// Table layout for wide screens.
export function EmployeesDesktopView({ employees }: Props) {
  const table = useEmployeesTable(employees);

  return <DataTable table={table} />;
}
