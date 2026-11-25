import { useCallback, useMemo } from 'react';
import { useSchemaSearchParams } from '@/shared/hooks/use-schema-search-params';
import { useDayjs, useToday } from '@/shared/i18n';
import type { DashboardPeriod } from '../constants/dashboard-period';
import { dashboardParamsSchema } from '../utils/dashboard-params';
import { resolvePeriodRange } from '../utils/resolve-period-range';

/** The dashboard's period, kept in the URL so a link opens the same numbers. */
export function useDashboardPeriod() {
  const { queryParams, setParams } = useSchemaSearchParams(
    dashboardParamsSchema,
  );
  const toDayjs = useDayjs();
  const todayDate = useToday();
  const period = queryParams.p;
  const range = useMemo(() => {
    const today = toDayjs(todayDate);

    return resolvePeriodRange({ period, today });
  }, [period, toDayjs, todayDate]);

  const setPeriod = useCallback(
    (next: DashboardPeriod) => setParams({ p: next }),
    [setParams],
  );

  return { period, range, setPeriod };
}
