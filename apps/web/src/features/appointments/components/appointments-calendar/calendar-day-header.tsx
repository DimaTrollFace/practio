import { dayjs } from '@practio/dates';
import clsx from 'clsx';
import { useDateLocale } from '@/shared/i18n';
import styles from './calendar-day-header.module.scss';

export interface CalendarDayHeaderProps {
  /** `YYYY-MM-DD`. */
  date: string;
  isToday: boolean;
}

/** The title over one day's employee columns. */
export function CalendarDayHeader({ date, isToday }: CalendarDayHeaderProps) {
  const locale = useDateLocale();

  return (
    <div
      className={clsx(styles.root, isToday && styles.today)}
      data-testid="calendar-day"
    >
      {/* A plain calendar day: no time zone, so it never shifts. */}
      {dayjs(date).locale(locale).format('dd, D MMM')}
    </div>
  );
}
