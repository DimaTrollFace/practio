import type { ClinicMoment, Dayjs } from '@practio/dates';
import { useEffect, useState } from 'react';
import { useDayjs } from '@/shared/i18n';

/** How often the clock is read again, in ms. */
const NOW_REFRESH_INTERVAL = 60_000;

const toClinicMoment = (moment: Dayjs): ClinicMoment => {
  const date = moment.format('YYYY-MM-DD');
  const minutes = moment.hour() * 60 + moment.minute();

  return { date, minutes };
};

/**
 * The clinic's current day and minute, read again every minute, so a slot
 * stops offering "+" soon after its time passes while the page stays open.
 */
export function useCalendarNow(): ClinicMoment {
  const toDayjs = useDayjs();
  const [now, setNow] = useState(() => toClinicMoment(toDayjs()));

  useEffect(() => {
    // The same minute keeps the same object, so the validators aren't rebuilt.
    const update = () => {
      setNow((previous) => {
        const next = toClinicMoment(toDayjs());
        const isSameMinute =
          previous.date === next.date && previous.minutes === next.minutes;

        return isSameMinute ? previous : next;
      });
    };
    // The clinic's time zone may have changed since the last read.
    update();
    const timer = window.setInterval(update, NOW_REFRESH_INTERVAL);

    return () => window.clearInterval(timer);
  }, [toDayjs]);

  return now;
}
