import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import EventBusyRoundedIcon from '@mui/icons-material/EventBusyRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import { ListItemIcon, ListItemText } from '@mui/material';
import { AppointmentStatus } from '@practio/appointments';
import type { ReactNode } from 'react';
import type { MenuButtonItem } from '@/shared/components/menu-button';
import { useTranslate } from '@/shared/i18n';
import { useAppointmentDelete } from '../../../hooks/use-appointment-delete';
import { useAppointmentNoShow } from '../../../hooks/use-appointment-no-show';
import type { Appointment } from '../../../types/appointment';
import { checkIsAppointmentDeletable } from '../../../utils/appointment-deletable';
import { checkIsStatusOffered } from '../../../utils/appointment-status-choice';
import { useAppointmentsCalendar } from '../context/appointments-calendar-context';

export interface UseMenuItemsResult {
  items: MenuButtonItem[];
  /** The delete confirmation; render it next to the menu. */
  dialog: ReactNode;
}

/**
 * What the "⋯" on an appointment card offers: open it; with write access,
 * mark a visit that has begun as a no-show, and delete it while it is
 * scheduled or confirmed.
 */
export function useMenuItems(appointment: Appointment): UseMenuItemsResult {
  const { t } = useTranslate();
  const { isWriteAllowed, now, openAppointment } = useAppointmentsCalendar();
  // Delete asks for confirmation first.
  const { onDelete, dialog } = useAppointmentDelete({ appointment });
  const onNoShow = useAppointmentNoShow(appointment);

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

  // Once a visit has begun it can't be cancelled; this records the patient missed it.
  const isNoShow = appointment.status === AppointmentStatus.NoShow;
  const isNoShowOffered = checkIsStatusOffered({
    appointment,
    status: AppointmentStatus.NoShow,
    now,
  });
  const isNoShowAllowed = isWriteAllowed && isNoShowOffered && !isNoShow;
  if (isNoShowAllowed) {
    items.push({
      label: (
        <>
          <ListItemIcon>
            <EventBusyRoundedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>{t('appointment-mark-no-show')}</ListItemText>
        </>
      ),
      onClick: onNoShow,
      'data-testid': 'calendar-appointment-menu-no-show',
    });
  }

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
