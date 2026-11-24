import { formatTime } from '@practio/dates';
import { useCallback } from 'react';
import { toast } from 'react-toastify';
import type { CalendarInterval } from '@/shared/components/calendar';
import { useTranslate } from '@/shared/i18n';
import { useAppDispatch } from '@/shared/store';
import {
  appointmentsApi,
  type DateRangeArgs,
  useUpdateAppointmentMutation,
} from '../api/appointments-api';
import { appointmentSaveErrorKey } from '../utils/appointment-error-message';

export interface AppointmentMove {
  appointmentId: string;
  employeeId: string;
  interval: CalendarInterval;
}

/**
 * Saves an appointment dragged or resized on the calendar. The cached range
 * changes at once, so the event stays where it was dropped; a failed save
 * puts it back and says so.
 */
export function useAppointmentMove(range: DateRangeArgs) {
  const { t } = useTranslate();
  const dispatch = useAppDispatch();
  const [updateAppointment] = useUpdateAppointmentMutation();

  return useCallback(
    async ({ appointmentId, employeeId, interval }: AppointmentMove) => {
      const changes = {
        employeeId,
        date: interval.date,
        startTime: formatTime(interval.start),
        endTime: formatTime(interval.end),
      };
      const patch = dispatch(
        appointmentsApi.util.updateQueryData(
          'appointments',
          range,
          (appointments) => {
            const appointment = appointments.find(
              ({ id }) => id === appointmentId,
            );

            if (appointment) {
              Object.assign(appointment, changes);
            }
          },
        ),
      );

      try {
        await updateAppointment({ id: appointmentId, body: changes }).unwrap();
      } catch (error) {
        patch.undo();
        toast.error(t(appointmentSaveErrorKey(error)));
      }
    },
    [dispatch, range, t, updateAppointment],
  );
}
