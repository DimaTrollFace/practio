import {
  APPOINTMENT_STATUSES,
  type AppointmentStatus,
} from '@practio/appointments';
import { useMemo } from 'react';
import { useTranslate } from '@/shared/i18n';
import type { SelectOption } from '@/shared/components/select';

/** Every appointment status as a select option with its translated name. */
export function useSourceAppointmentStatuses(): {
  data: SelectOption<AppointmentStatus>[];
} {
  const { t } = useTranslate();

  const data = useMemo(
    () =>
      APPOINTMENT_STATUSES.map((status) => ({
        id: status,
        title: t(`appointment-status-${status}`),
      })),
    [t],
  );

  return { data };
}
