import { AppointmentStatus } from '@practio/appointments';
import { useCallback } from 'react';
import { toast } from 'react-toastify';
import { formatPatientName } from '@/entities/patient';
import { isRtkApiError } from '@/shared/api';
import { useTranslate } from '@/shared/i18n';
import { useUpdateAppointmentMutation } from '../api/appointments-api';
import type { Appointment } from '../types/appointment';
import { appointmentSaveErrorKey } from '../utils/appointment-error-message';

/**
 * Marks the appointment as a no-show in one click: the visit has begun and
 * the patient did not come. Says how it went in a toast.
 */
export function useAppointmentNoShow(appointment: Appointment): () => void {
  const { t } = useTranslate();
  const [updateAppointment] = useUpdateAppointmentMutation();

  return useCallback(async () => {
    const body = { status: AppointmentStatus.NoShow };
    const result = await updateAppointment({ id: appointment.id, body });

    if (isRtkApiError(result)) {
      toast.error(t(appointmentSaveErrorKey(result.error)));
      return;
    }

    const name = formatPatientName(appointment.patient);
    toast.success(t('appointment-marked-no-show', { name }));
  }, [appointment, t, updateAppointment]);
}
