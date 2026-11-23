import type { CalendarRenderIntervalProps } from '../calendar-types';
import { formatClockTime } from '../intervals';
import styles from './default-time-label.module.scss';

/** The row's start time on the clinic's wall clock, centred on the row's top line. */
export function DefaultTimeLabel({ interval }: CalendarRenderIntervalProps) {
  return (
    <div className={styles.root}>
      <div className={styles.time}>{formatClockTime(interval.start)}</div>
    </div>
  );
}
