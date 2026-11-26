import { useMemo } from 'react';
import {
  type AppointmentStatusOption,
  useSourceAppointmentStatuses,
} from '@/entities/appointment';
import type { Appointment } from '../types/appointment';
import { checkIsStatusOffered } from '../utils/appointment-status-choice';
import { useClinicNow } from './use-clinic-now';

/** The status options the form offers for `appointment`, or for a new one. */
export function useAppointmentStatusOptions(
  appointment: Appointment | undefined,
): AppointmentStatusOption[] {
  const { data } = useSourceAppointmentStatuses();
  const now = useClinicNow();

  return useMemo(
    () =>
      data.filter((option) =>
        checkIsStatusOffered({ appointment, status: option.id, now }),
      ),
    [data, appointment, now],
  );
}
