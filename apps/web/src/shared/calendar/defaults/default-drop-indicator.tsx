import type { CalendarRenderDropIndicatorProps } from '../calendar-types';
import styles from './default-drop-indicator.module.scss';

/** A tinted block the size of the dragged event, where it would land. */
export function DefaultDropIndicator({
  rect,
}: CalendarRenderDropIndicatorProps) {
  return <div className={styles.root} style={{ height: rect.height }} />;
}
