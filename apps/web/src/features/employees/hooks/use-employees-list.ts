import { useEmployeesQuery } from '@/entities/employee';
import { useListStateContext, usePagedResult } from '@/shared/hooks/list-state';
import {
  toEmployeesSort,
  type EmployeesListFilters,
} from '../utils/employees-list-params';

/**
 * The current page of employees for the list state above
 * (`EmployeesDataProvider`): filters, sort and pagination become the query.
 */
export function useEmployeesList() {
  const { state, setPagination } = useListStateContext<EmployeesListFilters>();
  const { page, take } = state.pagination;

  // `data` keeps the previous page while the next one loads.
  const { data, isFetching, isError, refetch } = useEmployeesQuery({
    search: state.filters.search,
    role: state.filters.role ?? undefined,
    page,
    take,
    ...toEmployeesSort(state.orderBy),
  });
  const {
    items: employees,
    total,
    isEmpty,
  } = usePagedResult({ data, isFetching, isError });

  return {
    employees,
    total,
    isEmpty,
    isFetching,
    isError,
    refetch,
    pagination: state.pagination,
    setPagination,
  };
}
