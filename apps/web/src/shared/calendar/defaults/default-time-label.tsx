import { useFormatDate } from '@/shared/i18n';
import type { CalendarRenderIntervalProps } from '../calendar-types';
import styles from './default-time-label.module.scss';

/** The row's start time, on the clinic's clocks, centred on the row's top line. */
export function DefaultTimeLabel({ interval }: CalendarRenderIntervalProps) {
  const formatDate = useFormatDate();

  return (
    <div className={styles.root}>
      <div className={styles.time}>{formatDate(interval.start, 'HH:mm')}</div>
    </div>
  );
}
