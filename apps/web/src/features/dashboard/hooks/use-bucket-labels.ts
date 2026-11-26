import { dayjs } from '@practio/dates';
import { useCallback } from 'react';
import { useDateLocale, useTranslate } from '@/shared/i18n';
import { ChartBucket } from '../utils/chart-bucket';

/**
 * Labels for a bucket's first date: the day on an axis tick, and "Week of …"
 * in a tooltip when buckets are weeks.
 */
export function useBucketLabels(bucket: ChartBucket) {
  const { t } = useTranslate();
  const locale = useDateLocale();
  const isWeekly = bucket === ChartBucket.Week;

  const formatTick = useCallback(
    // Calendar dates have no zone: read them in UTC.
    (start: string) => dayjs.utc(start).locale(locale).format('D MMM'),
    [locale],
  );

  const formatTooltip = useCallback(
    (start: string) => {
      const day = formatTick(start);
      if (!isWeekly) return day;

      return t('dashboard-chart-week-of', { day });
    },
    [formatTick, isWeekly, t],
  );

  return { formatTick, formatTooltip };
}
