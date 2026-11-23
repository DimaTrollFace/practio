import clsx from 'clsx';
import type { CalendarRenderCellProps } from '../calendar-types';
import styles from './default-cell.module.scss';

/** A grid cell: shaded unless the resource is available then. */
export function DefaultCell({ isAvailable }: CalendarRenderCellProps) {
  return <div className={clsx(styles.root, isAvailable && styles.available)} />;
}
