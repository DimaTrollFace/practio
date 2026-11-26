import { AppointmentStatus } from '@practio/appointments';
import { formatTime } from '@practio/dates';
import clsx from 'clsx';
import {
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
  useRef,
} from 'react';
import type { CalendarRenderEventProps } from '@/shared/components/calendar';
import { useTranslate } from '@/shared/i18n';
import { formatPatientName } from '@/entities/patient';
import type { Appointment } from '../../../../types/appointment';
import {
  toKnownAppointmentStatus,
  useSourceAppointmentStatuses,
} from '@/entities/appointment';
import { EventMenu } from '../event-menu';
import { useAppointmentsCalendar } from '../../context/appointments-calendar-context';
import styles from './event-card.module.scss';

// A pointer that moved further than this, in pixels, dragged or resized: the
// click that follows the drop must not open the dialog.
const CLICK_SLOP = 4;

export type EventCardProps = CalendarRenderEventProps<Appointment>;

/**
 * An appointment on the calendar, outlined and tinted by its status: the
 * status icon, the patient and a "⋯" menu, then the status and length, then
 * the times. A click opens it; from the keyboard, "Open" in the "⋯" menu does.
 *
 * Not a button itself: the calendar's drag handle around it already is one,
 * and the "⋯" button sits inside it.
 */
export function EventCard({ event, isDraggable, isDragging }: EventCardProps) {
  const { t } = useTranslate();
  const { openAppointment } = useAppointmentsCalendar();
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const { data: appointment } = event;
  const isFreed =
    appointment.status === AppointmentStatus.Cancelled ||
    appointment.status === AppointmentStatus.NoShow;
  const { map: statusMap } = useSourceAppointmentStatuses();
  const knownStatus = toKnownAppointmentStatus(appointment.status);
  const {
    Icon,
    mainColor,
    lightColor,
    title: statusTitle,
  } = statusMap[knownStatus];
  const statusStyle = {
    '--status-main': mainColor,
    '--status-light': lightColor,
  } as CSSProperties;

  const handlePointerDown = (e: PointerEvent) => {
    pointerStart.current = { x: e.clientX, y: e.clientY };
  };

  const checkIsPointerMoved = (e: MouseEvent): boolean => {
    const start = pointerStart.current;
    if (start === null) return false;

    const distance = Math.hypot(e.clientX - start.x, e.clientY - start.y);

    return distance > CLICK_SLOP;
  };

  const handleClick = (e: MouseEvent) => {
    const isDragEnd = checkIsPointerMoved(e);
    if (isDragEnd) return;

    openAppointment(appointment.id);
  };

  return (
    <div
      className={clsx(
        styles.root,
        isFreed && styles.freed,
        isDraggable && styles.draggable,
        isDragging && styles.dragging,
      )}
      style={statusStyle}
      onPointerDownCapture={handlePointerDown}
      onClick={handleClick}
      data-testid="calendar-appointment"
      data-appointment-id={appointment.id}
    >
      <Icon className={styles.icon} />
      <span className={styles.content}>
        <span className={styles.header}>
          <span className={styles.patient}>
            {formatPatientName(appointment.patient)}
          </span>
          <EventMenu appointment={appointment} />
        </span>
        <span className={styles.row}>
          <span className={styles.ellipsis}>{statusTitle}</span>
          <span className={styles.nowrap}>
            {t('appointment-duration-minutes', {
              count: event.end - event.start,
            })}
          </span>
        </span>
        <span className={styles.ellipsis}>
          {formatTime(event.start)} – {formatTime(event.end)}
        </span>
      </span>
    </div>
  );
}
