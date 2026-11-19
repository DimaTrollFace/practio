import { AddOutlined } from '@mui/icons-material';
import {
  Button,
  Typography,
  useMediaQuery,
  useTheme,
  Box,
  Paper,
} from '@mui/material';
import { Permission } from '@practio/permissions';
import { useEffect } from 'react';
import { Link as RouterLink } from 'react-router';
import { useTranslate } from '@/shared/i18n';
import { useListStateContext } from '@/shared/list-state';
import { routes } from '@/shared/router';
import { useHasPermission } from '@/shared/session';
import {
  DataGridContainer,
  DataGridSegment,
  HeaderActions,
  HeaderSlotContent,
  ListResult,
  Pagination,
} from '@/shared/ui';
import { useEmployeesQuery } from '../api/employees';
import { EmployeeDataProvider } from '../components/employee-data-provider';
import { EmployeesFilters } from '../components/employees-filters';
import { EmployeesDesktopView } from '../components/employees-desktop-view';
import { EmployeesMobileView } from '../components/employees-mobile-view';
import {
  type EmployeesListFilters,
  toEmployeesSort,
} from '../model/employees-list-params';
import { ScrollRow } from '@/shared/ui';

function EmployeesView() {
  const { t } = useTranslate();
  const hasPermission = useHasPermission();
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
  const lastPage = Math.max(1, Math.ceil(total / take));

  // Deleting the only row on the last page leaves the page past the end:
  // move to the new last page instead of showing an empty table.
  useEffect(() => {
    if (!isFetching && data && page > lastPage) {
      setPagination({ page: lastPage });
    }
  }, [isFetching, data, page, lastPage, setPagination]);

  // A table needs width; small screens get one card per employee.
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const View = isMobile ? EmployeesMobileView : EmployeesDesktopView;

  const actions = hasPermission(Permission.EmployeesWrite) ? (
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
        {isMobile ? null : <HeaderActions>{actions}</HeaderActions>}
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
