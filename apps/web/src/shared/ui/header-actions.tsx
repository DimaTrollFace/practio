import { Divider } from '@mui/material';
import type { PropsWithChildren } from 'react';
import styles from './header-actions.module.scss';

/**
 * A page's actions in the layout header: pushed to the far end, after the
 * title, and separated from the account menu by a divider.
 */
export function HeaderActions({ children }: PropsWithChildren) {
  return (
    <>
      <div className={styles.root}>{children}</div>
      <Divider className={styles.divider} orientation="vertical" flexItem />
    </>
  );
}
