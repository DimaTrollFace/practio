import { Stack, Typography } from '@mui/material';
import { useTranslate } from '@/shared/i18n';
import { HeaderSlotContent } from '@/shared/ui';
import { EmployeesTable } from '../components/employees-table';

export function EmployeesPage() {
  const { t } = useTranslate();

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
      <Stack spacing={3} sx={{ p: { xs: 2, sm: 3 } }}>
        <EmployeesTable />
      </Stack>
    </>
  );
}
