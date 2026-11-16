import { Typography } from '@mui/material';
import { useTranslate } from '@/shared/i18n';
import {
  DataGridContainer,
  DataGridSegment,
  DataTable,
  FilterPanel,
  HeaderSlotContent,
  Input,
  ListResult,
  TablePagination,
} from '@/shared/ui';
import { useEmployeesTable } from '../hooks/use-employees-table';
import { sampleEmployees } from '../model/sample-employees';
import { EmployeeDataProvider } from '../components/employee-data-provider';

function EmployeesView() {
  const { t } = useTranslate();
  // Swap for the employees query once the API exists; its isLoading goes to ListResult.
  const employees = sampleEmployees;
  const isEmpty = employees.length === 0;
  const table = useEmployeesTable(employees);

  return (
    <>
      <HeaderSlotContent>
        <Typography
          variant="h4"
          component="h1"
          noWrap
          data-testid="employees-title"
        >
          {t('employees-title')}
        </Typography>
      </HeaderSlotContent>
      <DataGridContainer>
        <DataGridSegment>
          {/* Placeholder until the employees filter form exists. */}
          <FilterPanel onClear={() => undefined}>
            <Input
              size="small"
              placeholder={t('employees-search-placeholder')}
            />
          </FilterPanel>
        </DataGridSegment>
        <DataGridSegment fill>
          <ListResult isEmpty={isEmpty} data-testid="employees-table">
            {isEmpty ? null : <DataTable table={table} />}
          </ListResult>
        </DataGridSegment>
        {isEmpty ? null : (
          <DataGridSegment>
            <TablePagination table={table} />
          </DataGridSegment>
        )}
      </DataGridContainer>
    </>
  );
}

export function EmployeesPage() {
  return (
    <EmployeeDataProvider>
      <EmployeesView />
    </EmployeeDataProvider>
  );
}
