import { useMemo } from 'react';
import type { SelectOption } from '@/shared/components/select';
import { useEmployeesQuery } from '../api/employee-api';

// The API's page limit. A clinic has far fewer staff, so one page holds them all.
const MAX_EMPLOYEES = 100;

const NO_EMPLOYEES: SelectOption<string>[] = [];

/** Every employee as a select option, sorted by name. */
export function useSourceEmployees() {
  const { data, isLoading, isFetching } = useEmployeesQuery({
    search: '',
    page: 1,
    take: MAX_EMPLOYEES,
    orderBy: 'name',
    order: 'asc',
  });

  const options = useMemo(
    () =>
      data?.items.map(
        (employee): SelectOption<string> => ({
          id: employee.id,
          title: employee.name,
        }),
      ) ?? NO_EMPLOYEES,
    [data],
  );

  return { data: options, isLoading, isFetching };
}
