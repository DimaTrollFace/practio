import { Divider } from '@mui/material';
import clsx from 'clsx';
import type { ComponentProps } from 'react';
import styles from './header-actions.module.scss';

/** Any `div` props; they go to the element that holds the actions. */
export type HeaderActionsProps = ComponentProps<'div'>;

/**
 * A page's actions in the layout header: pushed to the far end, after the
 * title, and separated from the account menu by a divider.
 */
export function HeaderActions({ className, ...rest }: HeaderActionsProps) {
  return (
    <>
      <div {...rest} className={clsx(styles.root, className)} />
      <Divider className={styles.divider} orientation="vertical" flexItem />
    </>
  );
}
