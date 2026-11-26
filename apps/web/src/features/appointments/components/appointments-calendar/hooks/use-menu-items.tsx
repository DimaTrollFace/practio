import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import { ListItemIcon, ListItemText } from '@mui/material';
import type { ReactNode } from 'react';
import type { MenuButtonItem } from '@/shared/components/menu-button';
import { useTranslate } from '@/shared/i18n';
import { useAppointmentDelete } from '../../../hooks/use-appointment-delete';
import type { Appointment } from '../../../types/appointment';
import { checkIsAppointmentDeletable } from '../../../utils/appointment-deletable';
import { useAppointmentsCalendar } from '../context/appointments-calendar-context';

export interface UseMenuItemsResult {
  items: MenuButtonItem[];
  /** The delete confirmation; render it next to the menu. */
  dialog: ReactNode;
}

/**
 * What the "⋯" on an appointment card offers: open it, and delete it with
 * write access while it is scheduled or confirmed.
 */
export function useMenuItems(appointment: Appointment): UseMenuItemsResult {
  const { t } = useTranslate();
  const { isWriteAllowed, openAppointment } = useAppointmentsCalendar();
  // Delete asks for confirmation first.
  const { onDelete, dialog } = useAppointmentDelete({ appointment });

  const items: MenuButtonItem[] = [
    {
      label: (
        <>
          <ListItemIcon>
            <OpenInNewRoundedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>{t('action-open')}</ListItemText>
        </>
      ),
      onClick: () => openAppointment(appointment.id),
      'data-testid': 'calendar-appointment-menu-open',
    },
  ];

  const isAppointmentDeletable = checkIsAppointmentDeletable(appointment);
  const isDeleteAllowed = isWriteAllowed && isAppointmentDeletable;
  if (isDeleteAllowed) {
    items.push({
      label: (
        <>
          <ListItemIcon>
            <DeleteOutlineRoundedIcon fontSize="small" color="error" />
          </ListItemIcon>
          <ListItemText>{t('action-delete')}</ListItemText>
        </>
      ),
      onClick: onDelete,
      'data-testid': 'calendar-appointment-menu-delete',
    });
  }

  return { items, dialog };
}
