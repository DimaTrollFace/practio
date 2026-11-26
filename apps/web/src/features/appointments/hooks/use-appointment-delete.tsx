import { dayjs } from '@practio/dates';
import type { ReactNode } from 'react';
import { toast } from 'react-toastify';
import { formatPatientName } from '@/entities/patient';
import { isRtkApiError } from '@/shared/api';
import { useTranslate } from '@/shared/i18n';
import { DialogConfirm } from '@/shared/components/confirm-dialog';
import { useOpen } from '@/shared/hooks/use-open';
import { useDeleteAppointmentMutation } from '../api/appointments-api';
import type { Appointment } from '../types/appointment';
import { appointmentDeleteErrorKey } from '../utils/appointment-error-message';

export interface UseAppointmentDeleteOptions {
  appointment: Appointment;
  /** Runs after a successful delete, e.g. to close the edit dialog. */
  onDeleted?: () => void;
}

export interface UseAppointmentDeleteResult {
  /** Asks for confirmation; the delete runs on agree. */
  onDelete: () => void;
  /** The confirmation dialog; render it next to the button. */
  dialog: ReactNode;
}

// The delete flow without the button. The dialog stays open with a progress
// bar until the request settles.
export function useAppointmentDelete({
  appointment,
  onDeleted,
}: UseAppointmentDeleteOptions): UseAppointmentDeleteResult {
  const { t } = useTranslate();
  const { isOpen, onOpen, onClose } = useOpen();
  const [deleteAppointment, { isLoading }] = useDeleteAppointmentMutation();
  const name = formatPatientName(appointment.patient);

  const handleAgree = async () => {
    const result = await deleteAppointment(appointment.id);
    onClose();

    if (isRtkApiError(result)) {
      toast.error(t(appointmentDeleteErrorKey(result.error)));
      return;
    }

    toast.success(t('appointment-deleted', { name }));
    onDeleted?.();
  };

  const dialog = isOpen ? (
    <DialogConfirm
      title={t('appointment-delete-title')}
      isLoading={isLoading}
      onAgree={handleAgree}
      onDecline={onClose}
      ButtonAgreeProps={{ color: 'error', children: t('action-delete') }}
    >
      {t('appointment-delete-message', {
        name,
        // A calendar day: read as a local day, never shifted by a time zone.
        date: dayjs(appointment.date).format('ll'),
        time: appointment.startTime,
      })}
    </DialogConfirm>
  ) : null;

  return { onDelete: onOpen, dialog };
}
