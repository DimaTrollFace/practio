import { AddOutlined } from '@mui/icons-material';
import { Button, Typography, useMediaQuery, useTheme } from '@mui/material';
import { Permission } from '@practio/permissions';
import { Link as RouterLink } from 'react-router';
import { useTranslate } from '@/shared/i18n';
import { useListStateContext, usePagedResult } from '@/shared/hooks/list-state';
import { routes } from '@/shared/config/routes';
import { useHasPermission } from '@/shared/session';
import {
  DataGridContainer,
  DataGridSegment,
} from '@/shared/components/data-grid';
import { HeaderActions } from '@/shared/components/header-actions';
import { HeaderSlotContent } from '@/shared/components/header-slot';
import { ListResult } from '@/shared/components/list-result';
import { Pagination } from '@/shared/components/pagination';
import { RefreshButton } from '@/shared/components/refresh-button';
import { useEmployeesQuery } from '../api/employees';
import { EmployeesDataProvider } from '../components/employees-data-provider';
import { EmployeesFilters } from '../components/employees-filters';
import { EmployeesDesktopView } from '../components/employees-desktop-view';
import { EmployeesMobileView } from '../components/employees-mobile-view';
import {
  type EmployeesListFilters,
  toEmployeesSort,
} from '../model/employees-list-params';

function EmployeesView() {
  const { t } = useTranslate();
  const hasPermission = useHasPermission();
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

  // A table needs width; small screens get one card per employee.
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const View = isMobile ? EmployeesMobileView : EmployeesDesktopView;

  const add = hasPermission(Permission.EmployeesWrite) ? (
    <Button
      component={RouterLink}
      to={routes.employees.new.$buildPath({})}
      variant="contained"
      startIcon={<AddOutlined />}
      data-testid="employees-add"
    >
      {t('employees-add')}
    </Button>
  ) : null;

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
        <HeaderActions>
          <RefreshButton
            onRefresh={refetch}
            isLoading={isFetching}
            data-testid="employees-refresh"
          />
          {add}
        </HeaderActions>
      </HeaderSlotContent>
      <DataGridContainer>
        <DataGridSegment>
          <EmployeesFilters isLoading={isFetching} />
        </DataGridSegment>
        <DataGridSegment fill>
          <ListResult
            isEmpty={isEmpty}
            isLoading={isFetching}
            isError={isError}
            onRetry={refetch}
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
    <EmployeesDataProvider>
      <EmployeesView />
    </EmployeesDataProvider>
  );
}
