import { Box, Typography } from '@mui/material';
import { useTranslate } from '@/shared/i18n';
import { HeaderSlotContent, ListResult } from '@/shared/ui';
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
      <Box
        sx={{
          display: 'grid',
          // The list takes the free height and scrolls when rows do not fit.
          gridTemplateRows: 'auto minmax(0, 1fr) auto',
          height: '100%',
          p: { xs: 2, sm: 3 },
        }}
      >
        <div>Filters</div>
        <ListResult isEmpty={isEmpty} data-testid="employees-table">
          {isEmpty ? null : <EmployeesTable employees={employees} />}
        </ListResult>
        <div>Pagination</div>
      </Box>
    </>
  );
}
