import { AddOutlined } from '@mui/icons-material';
import { Button, Typography, useMediaQuery, useTheme } from '@mui/material';
import { Permission } from '@practio/permissions';
import { Link as RouterLink } from 'react-router';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/config/routes';
import { useCheckPermission } from '@/entities/session';
import {
  DataGridContainer,
  DataGridSegment,
} from '@/shared/components/data-grid';
import { HeaderActions } from '@/shared/components/header-actions';
import { HeaderSlotContent } from '@/shared/components/header-slot';
import { ListResult } from '@/shared/components/list-result';
import { Pagination } from '@/shared/components/pagination';
import { RefreshButton } from '@/shared/components/refresh-button';
import {
  EmployeesDataProvider,
  EmployeesDesktopView,
  EmployeesFilters,
  EmployeesMobileView,
  useEmployeesList,
} from '@/features/employees';

function EmployeesView() {
  const { t } = useTranslate();
  const checkIsPermitted = useCheckPermission();
  const {
    employees,
    total,
    isEmpty,
    isFetching,
    isError,
    refetch,
    pagination: { page, take },
    setPagination,
  } = useEmployeesList();

  // A table needs width; small screens get one card per employee.
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const View = isMobile ? EmployeesMobileView : EmployeesDesktopView;

  const add = checkIsPermitted(Permission.EmployeesWrite) ? (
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
        <DataGridSegment isFilling>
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
