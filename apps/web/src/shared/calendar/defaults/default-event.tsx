import type { CalendarRenderEventProps } from '../calendar-types';
import { formatClockTime } from '../intervals';
import styles from './default-event.module.scss';

/** The event's time range on a coloured block. */
export function DefaultEvent({ event }: CalendarRenderEventProps) {
  return (
    <div className={styles.root}>
      {formatClockTime(event.start)} – {formatClockTime(event.end)}
    </div>
  );
}
