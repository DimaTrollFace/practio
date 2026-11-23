import { useFormatDate } from '@/shared/i18n';
import type { CalendarRenderEventProps } from '../calendar-types';
import styles from './default-event.module.scss';

/** The event's time range on a coloured block. */
export function DefaultEvent({ event }: CalendarRenderEventProps) {
  const formatDate = useFormatDate();

  return (
    <div className={styles.root}>
      {formatDate(event.start, 'HH:mm')} – {formatDate(event.end, 'HH:mm')}
    </div>
  );
}
