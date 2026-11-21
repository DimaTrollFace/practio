import { useMemo } from 'react';
import { useDayjs } from '@/shared/i18n';

const DAYS_PER_WEEK = 7;

export interface Week {
  /**
   * The moment each day of the week starts on the clinic's clocks; the first
   * day follows the locale's week start.
   */
  dates: Date[];
  /** First day, `YYYY-MM-DD`. */
  from: string;
  /** Last day, `YYYY-MM-DD`, included. */
  to: string;
}

// The clinic's week that holds `anchor` (e.g. `useToday()`).
export function useWeek(anchor: Date): Week {
  const toDayjs = useDayjs();

  return useMemo(() => {
    const start = toDayjs(anchor).startOf('week');
    const days = Array.from({ length: DAYS_PER_WEEK }, (_, index) =>
      start.add(index, 'day'),
    );

    return {
      dates: days.map((day) => day.toDate()),
      from: start.format('YYYY-MM-DD'),
      to: days[DAYS_PER_WEEK - 1].format('YYYY-MM-DD'),
    };
  }, [anchor, toDayjs]);
}
