import type { ClinicMoment } from '@practio/dates';
import { useMemo } from 'react';
import { useDayjs } from '@/shared/i18n';

/**
 * The clinic's current day and minute. Read when the week changes, not on a
 * timer: a slot that passes while the page stays open is still offered until
 * the next week switch or reload.
 */
export function useCalendarNow(weekFrom: string): ClinicMoment {
  const toDayjs = useDayjs();

  return useMemo(() => {
    const moment = toDayjs();

    return {
      date: moment.format('YYYY-MM-DD'),
      minutes: moment.hour() * 60 + moment.minute(),
    };
    // `weekFrom` is not read: a new week is what re-reads the clock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toDayjs, weekFrom]);
}
