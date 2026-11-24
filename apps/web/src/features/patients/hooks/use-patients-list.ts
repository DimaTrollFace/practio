import { useListStateContext, usePagedResult } from '@/shared/hooks/list-state';
import { usePatientsQuery } from '../api/patients-api';
import {
  toPatientsSort,
  type PatientsListFilters,
} from '../utils/patients-list-params';

/**
 * The current page of patients for the list state above
 * (`PatientsDataProvider`): filters, sort and pagination become the query.
 */
export function usePatientsList() {
  const { state, setPagination } = useListStateContext<PatientsListFilters>();
  const { page, take } = state.pagination;

  // `data` keeps the previous page while the next one loads.
  const { data, isFetching, isError, refetch } = usePatientsQuery({
    search: state.filters.search,
    genderId: state.filters.gender ?? undefined,
    page,
    take,
    ...toPatientsSort(state.orderBy),
  });
  const {
    items: patients,
    total,
    isEmpty,
  } = usePagedResult({ data, isFetching, isError });

  return {
    patients,
    total,
    isEmpty,
    isFetching,
    isError,
    refetch,
    pagination: state.pagination,
    setPagination,
  };
}
