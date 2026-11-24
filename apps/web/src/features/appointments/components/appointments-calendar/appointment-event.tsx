import { AppointmentStatus } from '@practio/appointments';
import { formatTime } from '@practio/dates';
import clsx from 'clsx';
import { type MouseEvent, type PointerEvent, useRef } from 'react';
import type { CalendarRenderEventProps } from '@/shared/components/calendar';
import { formatPatientName } from '@/entities/patient';
import type { Appointment } from '../../types/appointment';
import styles from './appointment-event.module.scss';

// A pointer that moved further than this, in pixels, dragged or resized: the
// click that follows the drop must not open the dialog.
const CLICK_SLOP = 4;

export type AppointmentEventProps = CalendarRenderEventProps<Appointment> & {
  onOpen: (appointmentId: string) => void;
};

/** An appointment on the calendar: the patient and the times; a click opens it. */
export function AppointmentEvent({
  event,
  isDragging,
  onOpen,
}: AppointmentEventProps) {
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const { data: appointment } = event;
  const isFreed =
    appointment.status === AppointmentStatus.Cancelled ||
    appointment.status === AppointmentStatus.NoShow;

  const handlePointerDown = (e: PointerEvent) => {
    pointerStart.current = { x: e.clientX, y: e.clientY };
  };

  const handleClick = (e: MouseEvent) => {
    const start = pointerStart.current;
    const moved =
      start !== null &&
      Math.hypot(e.clientX - start.x, e.clientY - start.y) > CLICK_SLOP;

    if (!moved) onOpen(appointment.id);
  };

  return (
    <div
      role="button"
      tabIndex={-1}
      className={clsx(
        styles.root,
        isFreed && styles.freed,
        isDragging && styles.dragging,
      )}
      onPointerDownCapture={handlePointerDown}
      onClick={handleClick}
      data-testid="calendar-appointment"
    >
      <span className={styles.patient}>
        {formatPatientName(appointment.patient)}
      </span>
      <span className={styles.time}>
        {formatTime(event.start)} – {formatTime(event.end)}
      </span>
    </div>
  );
}
