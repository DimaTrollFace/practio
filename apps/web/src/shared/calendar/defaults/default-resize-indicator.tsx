import clsx from 'clsx';
import type { CalendarRenderResizeIndicatorProps } from '../calendar-types';
import { formatClockTime } from '../intervals';
import styles from './default-resize-indicator.module.scss';

/** The resized box with its new start and end times; red when the resize isn't allowed. */
export function DefaultResizeIndicator({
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
    >
      <div>{formatClockTime(interval.start)}</div>
      <div>{formatClockTime(interval.end)}</div>
    </div>
  );
}
