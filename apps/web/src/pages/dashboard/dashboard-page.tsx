import { Typography } from '@mui/material';
import { useTranslate } from '@/shared/i18n';
import { HeaderSlotContent } from '@/shared/components/header-slot';
import { DashboardGrid, DashboardOverview } from '@/features/dashboard';

export function DashboardPage() {
  const { t } = useTranslate();

  return (
    <>
      <HeaderSlotContent>
        <Typography
          variant="h4"
          component="h1"
          noWrap
          data-testid="dashboard-title"
        >
          {t('dashboard-title')}
        </Typography>
      </HeaderSlotContent>
      <DashboardGrid data-testid="dashboard">
        <DashboardOverview />
      </DashboardGrid>
    </>
  );
}
