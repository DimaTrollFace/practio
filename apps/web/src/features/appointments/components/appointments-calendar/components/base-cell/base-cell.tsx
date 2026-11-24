import clsx from 'clsx';
import type { ComponentProps } from 'react';
import styles from './base-cell.module.scss';

export type BaseCellProps = ComponentProps<'div'> & {
  /** The column's last row: it closes the grid with a bottom line. */
  isLast?: boolean;
};

/** The frame every grid cell shares: the lines and the off-hours shade. */
export function BaseCell({ isLast, className, ...rest }: BaseCellProps) {
  return (
    <div
      {...rest}
      className={clsx(styles.root, isLast && styles.last, className)}
    />
  );
}
