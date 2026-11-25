import clsx from 'clsx';
import type { ComponentProps } from 'react';
import styles from './dashboard-grid.module.scss';

/**
 * The dashboard's card grid: one column on phones, two from `md`.
 * A child spans the full width with `data-span="full"`.
 */
export function DashboardGrid({ className, ...rest }: ComponentProps<'div'>) {
  return <div className={clsx(styles.root, className)} {...rest} />;
}
