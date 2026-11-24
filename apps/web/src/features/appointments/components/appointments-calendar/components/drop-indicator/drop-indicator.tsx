import type { CSSProperties } from 'react';
import type { CalendarRenderDropIndicatorProps } from '@/shared/components/calendar';
import type { Appointment } from '../../../../types/appointment';
import { getAppointmentStatusConfig } from '../../../../utils/appointment-status-config';
import styles from './drop-indicator.module.scss';

/** Where the dragged appointment would land, tinted with its status. */
export function DropIndicator({
  rect,
  event,
}: CalendarRenderDropIndicatorProps<Appointment>) {
  const { mainColor, lightColor } = getAppointmentStatusConfig(
    event.data.status,
  );

  return (
    <div
      className={styles.root}
      style={
        {
          height: rect.height,
          '--status-main': mainColor,
          '--status-light': lightColor,
        } as CSSProperties
      }
      data-testid="calendar-drop-indicator"
    />
  );
}
