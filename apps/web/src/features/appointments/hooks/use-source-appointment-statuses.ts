import {
  APPOINTMENT_STATUSES,
  type AppointmentStatus,
} from '@practio/appointments';
import { useMemo } from 'react';
import { useTranslate } from '@/shared/i18n';
import type { SelectOption } from '@/shared/components/select';
import {
  type AppointmentStatusConfig,
  getAppointmentStatusConfig,
} from '../utils/appointment-status-config';

export type AppointmentStatusOption = SelectOption<AppointmentStatus> &
  AppointmentStatusConfig;

/** Every appointment status as a select option with its translated name, icon and colors. */
export function useSourceAppointmentStatuses(): {
  data: AppointmentStatusOption[];
} {
  const { t } = useTranslate();

  const data = useMemo(
    () =>
      APPOINTMENT_STATUSES.map((status) => ({
        id: status,
        title: t(`appointment-status-${status}`),
        ...getAppointmentStatusConfig(status),
      })),
    [t],
  );

  return { data };
}
