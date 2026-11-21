import type { Dayjs } from '@practio/dates';
import { useMemo } from 'react';

const DAYS_PER_WEEK = 7;

export interface Week {
  /**
   * The start of each day of the week on the clinic's clocks; the first day
   * follows the locale's week start.
   */
  dates: Dayjs[];
  /** First day, `YYYY-MM-DD`. */
  from: string;
  /** Last day, `YYYY-MM-DD`, included. */
  to: string;
}

// The week that holds `anchor`, in `anchor`'s locale and zone: pass a value
// from `useDayjs` or `useToday` so it is the clinic's week.
export function useWeek(anchor: Dayjs): Week {
  return useMemo(() => {
    const start = anchor.startOf('week');
    const dates = Array.from({ length: DAYS_PER_WEEK }, (_, index) =>
      start.add(index, 'day'),
    );

    return {
      dates,
      from: start.format('YYYY-MM-DD'),
      to: dates[DAYS_PER_WEEK - 1].format('YYYY-MM-DD'),
    };
  }, [anchor]);
}
