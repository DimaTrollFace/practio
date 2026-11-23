import clsx from 'clsx';
import {
  type CalendarRenderResizeHandlerProps,
  ResizeDirection,
} from '../calendar-types';
import styles from './default-resize-handler.module.scss';

/** A strip along the top or bottom edge of an event that starts a resize. */
export function DefaultResizeHandler({
  direction,
  onStart,
}: CalendarRenderResizeHandlerProps) {
  return (
    <div
      className={clsx(
        styles.root,
        direction === ResizeDirection.Top ? styles.top : styles.bottom,
      )}
      onPointerDown={onStart}
    />
  );
}
