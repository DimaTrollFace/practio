import { type ReactNode, useEffect } from 'react';
import { ListStateProvider, useListState } from '@/shared/hooks/list-state';
import { useSchemaSearchParams } from '@/shared/hooks/use-schema-search-params';
import {
  type CalendarFilters,
  calendarParamsSchema,
} from '../utils/calendar-params';

interface Props {
  children: ReactNode;
}

// Seeds the calendar's filters from the URL and writes them back on every change.
export function AppointmentsCalendarDataProvider({ children }: Props) {
  const { queryParams, defaultValues, setParams } =
    useSchemaSearchParams(calendarParamsSchema);

  const methods = useListState<CalendarFilters>({
    filters: {
      search: queryParams.search,
      week: queryParams.w,
      roles: queryParams.r,
    },
    defaultFilters: {
      search: defaultValues.search,
      week: defaultValues.w,
      roles: defaultValues.r,
    },
    // The calendar shows a whole week and has no pages.
    pagination: { take: 0 },
  });
  const { state } = methods;

  useEffect(() => {
    // Replace, so typing or switching weeks doesn't flood the browser history.
    setParams(
      {
        search: state.filters.search,
        w: state.filters.week,
        r: state.filters.roles,
      },
      { replace: true },
    );
  }, [setParams, state.filters]);

  return <ListStateProvider value={methods}>{children}</ListStateProvider>;
}
