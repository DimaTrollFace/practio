import { Divider, useMediaQuery, useTheme } from '@mui/material';
import clsx from 'clsx';
import type { ComponentProps } from 'react';
import { HeaderSlotContent } from '@/shared/components/header-slot';
import { ScrollRow } from '@/shared/components/scroll-row';
import styles from './header-actions.module.scss';

/** Any `div` props; they go to the element that holds the actions. */
export type HeaderActionsProps = ComponentProps<'div'>;

/**
 * A page's actions in the layout header. Any children: buttons, menus,
 * toggles. Desktop: pushed to the far end, after the title, and separated
 * from the account menu by a divider. Phones: a row under the bar that
 * scrolls sideways when the actions don't fit.
 */
export function HeaderActions({ className, ...rest }: HeaderActionsProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  if (isMobile) {
    return (
      <HeaderSlotContent name="actions">
        <Divider />
        <ScrollRow
          {...rest}
          align="center"
          className={clsx(styles.row, className)}
        />
      </HeaderSlotContent>
    );
  }

  return (
    <>
      <div {...rest} className={clsx(styles.root, className)} />
      <Divider className={styles.divider} orientation="vertical" flexItem />
    </>
  );
}
