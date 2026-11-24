import MoreHorizRoundedIcon from '@mui/icons-material/MoreHorizRounded';
import clsx from 'clsx';
import {
  type CalendarRenderResizeHandlerProps,
  ResizeDirection,
} from '@/shared/components/calendar';
import styles from './resize-handler.module.scss';

/** A grip on the top or bottom edge of an appointment; shows on hover. */
export function ResizeHandler({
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
      data-testid={`calendar-resize-${direction}`}
    >
      <MoreHorizRoundedIcon className={styles.icon} />
    </div>
  );
}
