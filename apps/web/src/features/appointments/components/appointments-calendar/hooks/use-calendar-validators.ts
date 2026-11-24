import type { ClinicMoment } from '@practio/dates';
import { useMemo } from 'react';
import {
  type CalendarInterval,
  type CalendarValidatorCellProps,
  type CalendarValidatorProps,
  type CalendarValidators,
  defaultValidateCanDrop,
  defaultValidateCellAvailable,
  defaultValidResize,
} from '@/shared/components/calendar';
import type { Appointment } from '../../../types/appointment';
import {
  type CalendarColumnData,
  findBookingConflict,
  isAppointmentLocked,
  isPastInterval,
} from '../../../utils/calendar-mapping';

type Validator = CalendarValidatorProps<Appointment, CalendarColumnData>;
type CellValidator = CalendarValidatorCellProps<
  Appointment,
  CalendarColumnData
>;

export interface UseCalendarValidatorsArgs {
  /** Every loaded appointment, also those the search hides. */
  appointments: Appointment[];
  now: ClinicMoment;
  canWrite: boolean;
}

/**
 * What the calendar allows: only with write access, only in the future, never
 * a locked appointment and never onto a clash.
 */
export function useCalendarValidators({
  appointments,
  now,
  canWrite,
}: UseCalendarValidatorsArgs): Partial<
  CalendarValidators<Appointment, CalendarColumnData>
> {
  return useMemo(() => {
    const isFuture = (interval: CalendarInterval) => {
      const isPast = isPastInterval({ interval, now });

      return !isPast;
    };

    // Clashes count every appointment, also those the search hides or that
    // have no column, as the API does.
    const isFree = ({ event, toInterval, toResource }: Validator) => {
      const conflict = findBookingConflict({
        appointments,
        moved: event.data,
        target: {
          date: toResource.data.date,
          employeeId: toResource.data.employee.id,
          interval: toInterval,
        },
      });

      return conflict === null;
    };

    const canChange = ({ event }: Validator) => {
      if (!canWrite) return false;

      const isLocked = isAppointmentLocked(event.data);
      const hasStarted = !isFuture(event);

      return !isLocked && !hasStarted;
    };

    // A drop and a resize end the same way: the new time must be ahead and free.
    const canPlace = (props: Validator) => {
      const isTargetFuture = isFuture(props.toInterval);
      const isTargetFree = isFree(props);

      return isTargetFuture && isTargetFree;
    };

    const canDrop = (props: Validator) => {
      const fitsGrid = defaultValidateCanDrop(props);

      return fitsGrid && canPlace(props);
    };

    const validResize = (props: Validator) => {
      const fitsGrid = defaultValidResize(props);

      return fitsGrid && canPlace(props);
    };

    const cellAvailable = (props: CellValidator) => {
      const isWorkingTime = defaultValidateCellAvailable(props);
      const isCellFuture = isFuture(props.interval);

      return isWorkingTime && isCellFuture;
    };

    return {
      canDrag: canChange,
      canResize: canChange,
      canDrop,
      validResize,
      cellAvailable,
    };
  }, [appointments, now, canWrite]);
}
