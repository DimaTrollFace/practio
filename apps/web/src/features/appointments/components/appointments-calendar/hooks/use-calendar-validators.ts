import {
  checkIsDurationAllowed,
  checkIsWithinBookingHorizon,
} from '@practio/appointments';
import type { ClinicMoment } from '@practio/dates';
import { groupBy } from 'lodash';
import { useMemo } from 'react';
import {
  type CalendarInterval,
  type CalendarValidatorCellProps,
  type CalendarValidatorProps,
  type CalendarValidators,
  DEFAULT_VALIDATORS,
} from '@/shared/components/calendar';
import type { Appointment } from '../../../types/appointment';
import {
  type AppointmentEvent,
  type CalendarColumnData,
  findBookingConflict,
  checkIsAppointmentLocked,
  checkIsPastInterval,
} from '../../../utils/calendar-mapping';
import { checkIsIntervalInside } from '@/shared/components/calendar/intervals';

type Validator = CalendarValidatorProps<Appointment, CalendarColumnData>;
type CellValidator = CalendarValidatorCellProps<
  Appointment,
  CalendarColumnData
>;

export interface UseCalendarValidatorsArgs {
  /** Every loaded appointment's event, also those the search hides. */
  events: AppointmentEvent[];
  now: ClinicMoment;
  isWriteAllowed: boolean;
}

/**
 * What the calendar allows: only with write access, only in the future and
 * within the booking horizon, never a locked appointment, never onto a clash,
 * and never a resize past the allowed duration.
 */
export function useCalendarValidators({
  events,
  now,
  isWriteAllowed,
}: UseCalendarValidatorsArgs): Partial<
  CalendarValidators<Appointment, CalendarColumnData>
> {
  return useMemo(() => {
    // The appointments that still hold their time, by column, so a cell looks
    // only at its own column's instead of filtering the whole week.
    const heldEvents = events.filter((event) => !event.isTimeFree);
    const heldByColumn = groupBy(heldEvents, (event) => event.resourceId);

    const checkIsFuture = (interval: CalendarInterval) => {
      const isPast = checkIsPastInterval({ interval, now });

      return !isPast;
    };

    // Clashes count every appointment, also those the search hides or that
    // have no column, as the API does.
    const checkIsFree = ({ event, toInterval, toResource }: Validator) => {
      const conflict = findBookingConflict({
        events,
        moved: event,
        resourceId: toResource.id,
        interval: toInterval,
      });

      return conflict === null;
    };

    const checkIsChangeable = ({ event }: Validator) => {
      if (!isWriteAllowed) return false;

      const isLocked = checkIsAppointmentLocked(event.data);
      const isStarted = !checkIsFuture(event);

      return !isLocked && !isStarted;
    };

    const checkIsBookable = (interval: CalendarInterval) => {
      const isFuture = checkIsFuture(interval);
      const isWithinHorizon = checkIsWithinBookingHorizon({
        date: interval.date,
        now,
      });

      return isFuture && isWithinHorizon;
    };

    // A drop and a resize end the same way: the new time must be bookable,
    // free and of an allowed duration.
    const checkIsPlaceable = (props: Validator) => {
      const isTargetBookable = checkIsBookable(props.toInterval);
      const isTargetFree = checkIsFree(props);
      const isDurationAllowed = checkIsDurationAllowed(props.toInterval);

      return isTargetBookable && isTargetFree && isDurationAllowed;
    };

    const checkIsDropAllowed = (props: Validator) => {
      const isInWorkingSlots = DEFAULT_VALIDATORS.checkIsDropAllowed(props);

      return isInWorkingSlots && checkIsPlaceable(props);
    };

    const checkIsResizeAllowed = (props: Validator) => {
      const isInWorkingSlots = DEFAULT_VALIDATORS.checkIsResizeAllowed(props);

      return isInWorkingSlots && checkIsPlaceable(props);
    };

    // Only appointments in the cell's own column that still hold their time
    // cover it; a cancelled or no-show one leaves the cell bookable.
    const checkIsCellAvailable = (props: CellValidator) => {
      const isWorkingTime = DEFAULT_VALIDATORS.checkIsCellAvailable(props);
      const isCellBookable = checkIsBookable(props.interval);
      const columnEvents = heldByColumn[props.resource.id] ?? [];
      const isUnderEvent = checkIsIntervalInside(props.interval, columnEvents);

      return isWorkingTime && isCellBookable && !isUnderEvent;
    };

    return {
      checkIsDraggable: checkIsChangeable,
      checkIsResizable: checkIsChangeable,
      checkIsDropAllowed,
      checkIsResizeAllowed,
      checkIsCellAvailable,
    };
  }, [events, now, isWriteAllowed]);
}
