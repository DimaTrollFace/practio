import {
  APPOINTMENT_STATUSES,
  type AppointmentStatus,
} from '@practio/appointments';
import keyBy from 'lodash/keyBy';
import { useMemo } from 'react';
import { useTranslate } from '@/shared/i18n';
import type { SelectOption } from '@/shared/components/select';
import {
  type AppointmentStatusConfig,
  getAppointmentStatusConfig,
} from '../utils/appointment-status-config';

export type AppointmentStatusOption = SelectOption<AppointmentStatus> &
  AppointmentStatusConfig;

/**
 * Every appointment status as a select option with its translated name, icon
 * and colors, and the same options by status.
 */
export function useSourceAppointmentStatuses(): {
  data: AppointmentStatusOption[];
  map: Record<AppointmentStatus, AppointmentStatusOption>;
} {
  const { t } = useTranslate();

  const data = useMemo(
    () =>
      APPOINTMENT_STATUSES.map((status) => {
        const config = getAppointmentStatusConfig(status);
        const title = t(config.labelKey);

        return { id: status, title, ...config };
      }),
    [t],
  );

  // Every status has an option, so the map has every key.
  const map = useMemo(
    () =>
      keyBy(data, 'id') as Record<AppointmentStatus, AppointmentStatusOption>,
    [data],
  );

  return { data, map };
}
