import { Paper } from '@mui/material';
import { useTable } from '@tanstack/react-table';
import { DataTable } from '@/shared/ui';
import { useEmployeesColumns } from '../hooks/use-employees-columns';
import { employeesTableFeatures } from '../model/employees-table-features';
import { sampleEmployees } from '../model/sample-employees';

export function EmployeesTable() {
  const columns = useEmployeesColumns();

  const table = useTable({
    features: employeesTableFeatures,
    columns,
    data: sampleEmployees,
    getRowId: (employee) => employee.id,
  });

  return (
    <Paper data-testid="employees-table" sx={{ overflowX: 'auto' }}>
      <DataTable table={table} />
    </Paper>
  );
}
