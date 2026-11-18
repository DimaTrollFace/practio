import { Typography } from '@mui/material';
import { useTranslate } from '@/shared/i18n';

export function EmployeeSchedulesTab() {
  const { t } = useTranslate();

  return (
    <Typography color="text.secondary" data-testid="employee-schedules">
      {t('employee-schedules-coming-soon')}
    </Typography>
  );
}
