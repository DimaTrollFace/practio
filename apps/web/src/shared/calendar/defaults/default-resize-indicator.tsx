import clsx from 'clsx';
import { useFormatDate } from '@/shared/i18n';
import type { CalendarRenderResizeIndicatorProps } from '../calendar-types';
import styles from './default-resize-indicator.module.scss';

/** The resized box with its new start and end times; red when the resize isn't allowed. */
export function DefaultResizeIndicator({
  isValid,
  rect,
  interval,
}: CalendarRenderResizeIndicatorProps) {
  const formatDate = useFormatDate();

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
      <div>{formatDate(interval.start, 'HH:mm')}</div>
      <div>{formatDate(interval.end, 'HH:mm')}</div>
    </div>
  );
}
