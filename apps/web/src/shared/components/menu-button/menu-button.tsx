import {
  Menu,
  MenuItem,
  type MenuItemProps,
  type MenuProps,
} from '@mui/material';
import { mergeSlotProps } from '@mui/material/utils';
import clsx from 'clsx';
import { type MouseEvent, type ReactNode, useId, useState } from 'react';
import { stopPropagation } from '@/shared/utils/event-handlers';
import styles from './menu-button.module.scss';

export type MenuButtonItem = Omit<MenuItemProps, 'children' | 'title'> & {
  /** What the item shows. */
  label: ReactNode;
  /** Goes to the item's `<li>`; locate items by this in tests. */
  'data-testid'?: string;
};

/** Spread these onto the element that opens the menu. */
export interface MenuButtonTriggerProps {
  id: string;
  'aria-controls': string | undefined;
  'aria-expanded': boolean;
  'aria-haspopup': 'menu';
  onClick: (event: MouseEvent<HTMLElement>) => void;
}

export interface MenuButtonProps {
  items: MenuButtonItem[];
  /** Renders the trigger: `(trigger) => <IconButton {...trigger} />`. */
  children: (trigger: MenuButtonTriggerProps) => ReactNode;
  /** Close the menu after an item is clicked. Defaults to `true`. */
  isClosingOnClick?: boolean;
  /** Extra props for the MUI `Menu`; it owns `open`, `anchorEl` and `onClose`. */
  menuProps?: Partial<Omit<MenuProps, 'open' | 'anchorEl' | 'onClose'>>;
}

/**
 * A trigger that opens a menu of items below it, aligned to its right edge.
 * Clicks on the trigger and inside the menu don't reach parent handlers, so
 * it is safe inside clickable cards and rows (the menu is portaled, but React
 * events still bubble through the component tree).
 */
export function MenuButton({
  items,
  children,
  isClosingOnClick = true,
  menuProps,
}: MenuButtonProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const triggerId = useId();
  const menuId = useId();
  const isOpen = Boolean(anchor);

  const close = () => {
    setAnchor(null);
  };

  return (
    <>
      {children({
        id: triggerId,
        'aria-controls': isOpen ? menuId : undefined,
        'aria-expanded': isOpen,
        'aria-haspopup': 'menu',
        onClick: (event) => {
          event.stopPropagation();
          setAnchor(event.currentTarget);
        },
      })}
      <Menu
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        {...menuProps}
        id={menuId}
        anchorEl={anchor}
        open={isOpen}
        onClose={close}
        onClick={stopPropagation}
        slotProps={{
          ...menuProps?.slotProps,
          list: mergeSlotProps(menuProps?.slotProps?.list, {
            'aria-labelledby': triggerId,
          }),
        }}
      >
        {items.map(({ label, className, onClick, ...item }, index) => (
          <MenuItem
            key={index}
            {...item}
            className={clsx(styles.item, className)}
            onClick={(event) => {
              onClick?.(event);
              if (isClosingOnClick) {
                close();
              }
            }}
          >
            {label}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
