import { eachDayOfInterval, endOfWeek, format, startOfWeek } from 'date-fns';
import { useMemo } from 'react';
import { useDateOptions } from '@/shared/i18n';

export interface Week {
  /**
   * The start of each day of the week on the clinic's clocks; the first day
   * follows the locale.
   */
  dates: Date[];
  /** First day, `YYYY-MM-DD`. */
  from: string;
  /** Last day, `YYYY-MM-DD`, included. */
  to: string;
}

// The clinic's week that holds `anchor` (e.g. `useToday()`).
export function useWeek(anchor: Date): Week {
  const options = useDateOptions();

  return useMemo(() => {
    const start = startOfWeek(anchor, options);
    const end = endOfWeek(anchor, options);

    return {
      dates: eachDayOfInterval({ start, end }, options),
      from: format(start, 'yyyy-MM-dd', options),
      to: format(end, 'yyyy-MM-dd', options),
    };
  }, [anchor, options]);
}
