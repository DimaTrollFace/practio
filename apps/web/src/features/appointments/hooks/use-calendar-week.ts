import { dayjs } from '@practio/dates';
import { useCallback, useMemo } from 'react';
import { useDayjs, useTimeZone, useToday } from '@/shared/i18n';
import { useWeek } from '@/shared/hooks/use-week';

/**
 * The week a `CalendarFilters['week']` value stands for, and the reverse:
 * `toValue` turns a picked week start back into a value, empty for this week.
 */
export function useCalendarWeek(value: string) {
  const toDayjs = useDayjs();
  const timeZone = useTimeZone();
  const today = useToday();

  // `YYYY-MM-DD` is a day on the clinic's clocks, not the browser's.
  const anchor = useMemo(() => {
    if (!value) return today;

    const day = timeZone ? dayjs.tz(value, timeZone) : dayjs(value);

    return day.toDate();
  }, [value, today, timeZone]);

  const week = useWeek(anchor);
  const currentWeek = useWeek(today);

  const toValue = useCallback(
    (weekStart: Date) => {
      const from = toDayjs(weekStart).startOf('week').format('YYYY-MM-DD');

      return from === currentWeek.from ? '' : from;
    },
    [toDayjs, currentWeek.from],
  );

  return { anchor, week, toValue };
}
