import { formatTime } from '@practio/dates';
import clsx from 'clsx';
import type { CalendarRenderIntervalProps } from '@/shared/components/calendar';
import styles from './interval.module.scss';

/** The row's start time on its top line; full hours stand out. The first sits just below its line. */
export function Interval({ interval, isFirst }: CalendarRenderIntervalProps) {
  const isFullHour = interval.start % 60 === 0;

  return (
    <div className={styles.root}>
      <span
        className={clsx(
          styles.time,
          isFullHour && styles.hour,
          isFirst && styles.first,
        )}
      >
        {formatTime(interval.start)}
      </span>
    </div>
  );
}
