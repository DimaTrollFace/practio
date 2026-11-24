import { type ReactNode, useEffect } from 'react';
import { ListStateProvider, useListState } from '@/shared/hooks/list-state';
import { useSchemaSearchParams } from '@/shared/hooks/use-schema-search-params';
import type { EmployeeSortField } from '@/entities/employee';
import {
  type EmployeesListFilters,
  employeesListParamsSchema,
} from '../utils/employees-list-params';

interface Props {
  children: ReactNode;
}

// Seeds the list state from the URL and writes it back on every change.
export function EmployeesDataProvider({ children }: Props) {
  const { queryParams, defaultValues, setParams } = useSchemaSearchParams(
    employeesListParamsSchema,
  );

  const methods = useListState<EmployeesListFilters>({
    filters: { search: queryParams.search, role: queryParams.r ?? null },
    defaultFilters: { search: defaultValues.search, role: null },
    pagination: { page: queryParams.p, take: queryParams.t },
    orderBy: queryParams.oF
      ? { field: queryParams.oF, order: queryParams.oD ?? null }
      : null,
  });
  const { state } = methods;

  useEffect(() => {
    // Replace, so typing or paging doesn't flood the browser history.
    setParams(
      {
        search: state.filters.search,
        p: state.pagination.page,
        t: state.pagination.take,
        // ListOrder.field is a plain string; an unknown field reads back as no sort.
        oF: state.orderBy?.field as EmployeeSortField | undefined,
        oD: state.orderBy?.order,
        r: state.filters.role ?? undefined,
      },
      { replace: true },
    );
  }, [setParams, state]);

  return <ListStateProvider value={methods}>{children}</ListStateProvider>;
}
