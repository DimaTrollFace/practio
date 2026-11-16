import { Typography } from '@mui/material';
import { useTranslate } from '@/shared/i18n';
import {
  DataGridContainer,
  DataGridSegment,
  HeaderSlotContent,
  ListResult,
} from '@/shared/ui';
import { EmployeesTable } from '../components/employees-table';
import { sampleEmployees } from '../model/sample-employees';

export function EmployeesPage() {
  const { t } = useTranslate();
  // Swap for the employees query once the API exists; its isLoading goes to ListResult.
  const employees = sampleEmployees;
  const isEmpty = employees.length === 0;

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
        <DataGridSegment>Filters</DataGridSegment>
        <DataGridSegment fill>
          <ListResult isEmpty={isEmpty} data-testid="employees-table">
            {isEmpty ? null : <EmployeesTable employees={employees} />}
          </ListResult>
        </DataGridSegment>
        <DataGridSegment>Pagination</DataGridSegment>
      </DataGridContainer>
    </>
  );
}
