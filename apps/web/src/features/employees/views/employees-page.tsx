import { Typography } from '@mui/material';
import { useTranslate } from '@/shared/i18n';
import { useListStateContext } from '@/shared/list-state';
import {
  DataGridContainer,
  DataGridSegment,
  HeaderSlotContent,
  ListResult,
  Pagination,
} from '@/shared/ui';
import { useEmployeesQuery } from '../api/employees';
import { EmployeeDataProvider } from '../components/employee-data-provider';
import { EmployeesFilters } from '../components/employees-filters';
import { EmployeesDesktopView } from '../components/employees-desktop-view';
import {
  type EmployeesListFilters,
  toEmployeesSort,
} from '../model/employees-list-params';

function EmployeesView() {
  const { t } = useTranslate();
  const { state, setPagination } = useListStateContext<EmployeesListFilters>();
  const { page, take } = state.pagination;

  // `data` keeps the previous page while the next one loads.
  const { data, isFetching } = useEmployeesQuery({
    search: state.filters.search,
    role: state.filters.role ?? undefined,
    page,
    take,
    ...toEmployeesSort(state.orderBy),
  });
  const employees = data?.items ?? [];
  const total = data?.total ?? 0;
  const isEmpty = !isFetching && total === 0;

  const View = EmployeesDesktopView;

  return (
    <>
      <HeaderSlotContent>
        <Typography
          variant="h4"
          component="h1"
          noWrap
          data-testid="employees-title"
        >
          {t('employees-title')}
        </Typography>
      </HeaderSlotContent>
      <DataGridContainer>
        <DataGridSegment>
          <EmployeesFilters isLoading={isFetching} />
        </DataGridSegment>
        <DataGridSegment fill>
          <ListResult
            isEmpty={isEmpty}
            isLoading={isFetching}
            data-testid="employees-table"
          >
            <View employees={employees} />
          </ListResult>
        </DataGridSegment>
        <DataGridSegment>
          <Pagination
            page={page}
            take={take}
            count={total}
            onPageChange={(next) => setPagination({ page: next })}
            // A new page size changes what page N holds, so start over.
            onTakeChange={(next) => setPagination({ take: next, page: 1 })}
          />
        </DataGridSegment>
      </DataGridContainer>
    </>
  );
}

export function EmployeesPage() {
  return (
    <EmployeeDataProvider>
      <EmployeesView />
    </EmployeeDataProvider>
  );
}
