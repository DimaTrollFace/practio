import { useMemo } from 'react';
import type { SelectOption } from '@/shared/components/select';
import { useTranslate } from '@/shared/i18n';
import {
  DASHBOARD_PERIODS,
  type DashboardPeriod,
} from '../constants/dashboard-period';

/** Every dashboard period as a select option with its translated name. */
export function useSourcePeriods(): { data: SelectOption<DashboardPeriod>[] } {
  const { t } = useTranslate();

  const data = useMemo(
    () =>
      DASHBOARD_PERIODS.map((period) => ({
        id: period,
        title: t(`dashboard-period-${period}`),
      })),
    [t],
  );

  return { data };
}
