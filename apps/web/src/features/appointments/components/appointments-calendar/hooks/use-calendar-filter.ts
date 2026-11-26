import { useDeferredValue, useMemo } from 'react';
import { useListStateContext } from '@/shared/hooks/list-state';
import type { CalendarFilters } from '../../../utils/calendar-params';
import {
  type AppointmentEvent,
  type AppointmentResource,
  factoryEmployeeFilter,
  factoryPatientFilter,
} from '../../../utils/calendar-mapping';

export interface UseCalendarFilterArgs {
  resources: AppointmentResource[];
  events: AppointmentEvent[];
}

/**
 * The columns and events the list filters leave: the employees pick the columns,
 * the search picks the events by patient name. An event whose column is
 * filtered out stays in the list; the calendar draws only the events that have
 * a column.
 */
export function useCalendarFilter({
  resources,
  events,
}: UseCalendarFilterArgs) {
  const {
    state: { filters },
  } = useListStateContext<CalendarFilters>();
  const { search, employeeIds } = filters;
  // Typing in the search stays responsive while the calendar redraws.
  const query = useDeferredValue(search);

  const filteredResources = useMemo(() => {
    const checkIsEmployeePicked = factoryEmployeeFilter({ employeeIds });

    return resources.filter(checkIsEmployeePicked);
  }, [resources, employeeIds]);
  const filteredEvents = useMemo(() => {
    const checkIsPatientFound = factoryPatientFilter({ query });

    return events.filter(checkIsPatientFound);
  }, [events, query]);

  return {
    resources: filteredResources,
    events: filteredEvents,
  };
}
