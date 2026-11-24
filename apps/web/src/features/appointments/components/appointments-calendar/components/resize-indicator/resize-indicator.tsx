import { formatTime } from '@practio/dates';
import clsx from 'clsx';
import type { CalendarRenderResizeIndicatorProps } from '@/shared/components/calendar';
import styles from './resize-indicator.module.scss';

/** The resized box with its new start and end in badges; red when it can't go there. */
export function ResizeIndicator({
  isValid,
  rect,
  interval,
}: CalendarRenderResizeIndicatorProps) {
  return (
    <div
      className={clsx(styles.root, !isValid && styles.invalid)}
      style={{
        top: rect.top,
        insetInlineStart: rect.left,
        width: rect.width,
        height: rect.height,
      }}
      data-testid="calendar-resize-indicator"
    >
      <span className={styles.time}>{formatTime(interval.start)}</span>
      <span className={styles.time}>{formatTime(interval.end)}</span>
    </div>
  );
}
