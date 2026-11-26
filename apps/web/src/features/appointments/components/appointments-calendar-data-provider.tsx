import { type ReactNode, useEffect, useMemo } from 'react';
import { ListStateProvider, useListState } from '@/shared/hooks/list-state';
import { useSchemaSearchParams } from '@/shared/hooks/use-schema-search-params';
import { useCurrentUserQuery } from '@/entities/session';
import {
  type CalendarFilters,
  factoryCalendarParamsSchema,
} from '../utils/calendar-params';

interface Props {
  children: ReactNode;
}

// Seeds the calendar's filters from the URL and writes them back on every change.
export function AppointmentsCalendarDataProvider({ children }: Props) {
  // The auth middleware loads the user before the page, so it's cached here.
  const { data: currentUser } = useCurrentUserQuery();
  const currentEmployeeId = currentUser?.id;
  const schema = useMemo(
    () => factoryCalendarParamsSchema({ currentEmployeeId }),
    [currentEmployeeId],
  );
  const { queryParams, defaultValues, setParams } =
    useSchemaSearchParams(schema);

  const methods = useListState<CalendarFilters>({
    filters: {
      search: queryParams.search,
      week: queryParams.w,
      employeeIds: queryParams.e,
    },
    defaultFilters: {
      search: defaultValues.search,
      week: defaultValues.w,
      employeeIds: defaultValues.e,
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
        e: state.filters.employeeIds,
      },
      { replace: true },
    );
  }, [setParams, state.filters]);

  return <ListStateProvider value={methods}>{children}</ListStateProvider>;
}
