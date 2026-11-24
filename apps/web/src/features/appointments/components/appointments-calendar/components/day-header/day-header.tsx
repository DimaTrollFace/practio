import { dayjs } from '@practio/dates';
import clsx from 'clsx';
import { useDateLocale } from '@/shared/i18n';
import { useAppointmentsCalendar } from '../../context/appointments-calendar-context';
import styles from './day-header.module.scss';

export interface DayHeaderProps {
  /** `YYYY-MM-DD`. */
  date: string;
}

/** The title over one day's employee columns: the weekday over the date; today is tinted and its date filled. */
export function DayHeader({ date }: DayHeaderProps) {
  const locale = useDateLocale();
  const { today } = useAppointmentsCalendar();
  const isToday = date === today;
  // A plain calendar day: no time zone, so it never shifts.
  const day = dayjs(date).locale(locale);

  return (
    <div
      className={clsx(styles.root, isToday && styles.today)}
      data-testid="calendar-day"
      data-today={isToday || undefined}
    >
      <span className={styles.weekday}>{day.format('ddd')}</span>
      <span className={styles.date}>{day.format('D MMM')}</span>
    </div>
  );
}
