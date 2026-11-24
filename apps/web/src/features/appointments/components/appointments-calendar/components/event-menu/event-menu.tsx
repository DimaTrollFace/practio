import MoreHorizRoundedIcon from '@mui/icons-material/MoreHorizRounded';
import { IconButton } from '@mui/material';
import clsx from 'clsx';
import type { ComponentProps } from 'react';
import { MenuButton } from '@/shared/components/menu-button';
import { useTranslate } from '@/shared/i18n';
import { stopPropagation } from '@/shared/utils/event-handlers';
import type { Appointment } from '../../../../types/appointment';
import { useMenuItems } from '../../hooks/use-menu-items';
import styles from './event-menu.module.scss';

export type EventMenuProps = ComponentProps<'span'> & {
  appointment: Appointment;
};

/**
 * The "⋯" on an appointment card: open it or delete it. The wrapper keeps its
 * pointer, key and click events (the delete dialog's too, which bubble through
 * the React tree from the portal) away from the card, so none of them starts
 * a drag or opens the appointment.
 */
export function EventMenu({ appointment, className, ...rest }: EventMenuProps) {
  const { t } = useTranslate();
  const { items, dialog } = useMenuItems(appointment);

  return (
    <span
      {...rest}
      className={clsx(styles.root, className)}
      onClick={stopPropagation}
      onPointerDown={stopPropagation}
      onMouseDown={stopPropagation}
      onTouchStart={stopPropagation}
      onKeyDown={stopPropagation}
    >
      <MenuButton items={items}>
        {(trigger) => (
          <IconButton
            {...trigger}
            size="small"
            className={styles.trigger}
            aria-label={t('appointment-actions')}
            data-testid="calendar-appointment-menu"
          >
            <MoreHorizRoundedIcon fontSize="inherit" />
          </IconButton>
        )}
      </MenuButton>
      {dialog}
    </span>
  );
}
