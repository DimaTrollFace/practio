import { useCallback } from 'react';
import type {
  CalendarDragEndProps,
  CalendarResizeEndProps,
} from '@/shared/components/calendar';
import type { DateRangeArgs } from '../../../api/appointments-api';
import { useAppointmentMove } from '../../../hooks/use-appointment-move';
import type { Appointment } from '../../../types/appointment';
import type { CalendarColumnData } from '../../../utils/calendar-mapping';

type MoveEndProps =
  | CalendarDragEndProps<Appointment, CalendarColumnData>
  | CalendarResizeEndProps<Appointment, CalendarColumnData>;

/** Saves an appointment dropped or resized on the calendar: its new employee and time. */
export function useCalendarMove(range: DateRangeArgs) {
  const moveAppointment = useAppointmentMove(range);

  return useCallback(
    ({ event, interval, resource }: MoveEndProps) => {
      moveAppointment({
        appointmentId: event.id,
        employeeId: resource.data.employee.id,
        interval,
      });
    },
    [moveAppointment],
  );
}
