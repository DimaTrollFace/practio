import { Typography } from '@mui/material';
import { useTranslate } from '@/shared/i18n';
import { useListStateContext } from '@/shared/list-state';
import {
  DataGridContainer,
  DataGridSegment,
  FilterPanel,
  HeaderSlotContent,
  Input,
  ListResult,
  Pagination,
} from '@/shared/ui';
import { EmployeeDataProvider } from '../components/employee-data-provider';
import { EmployeesDesktopView } from '../components/employees-desktop-view';
import type { EmployeesListFilters } from '../model/employees-list-params';
import { sampleEmployees } from '../model/sample-employees';

function EmployeesView() {
  const { t } = useTranslate();
  const { state, setPagination } = useListStateContext<EmployeesListFilters>();
  const { page, take } = state.pagination;

  // Swap for the employees query once the API exists. The server pages by
  // page/take and returns one page plus the total; isLoading goes to ListResult.
  const employees = sampleEmployees;
  const total = sampleEmployees.length;
  const pageCount = Math.ceil(total / take);
  const isEmpty = total === 0;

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
          {/* Placeholder until the employees filter form exists. */}
          <FilterPanel onClear={() => undefined}>
            <Input
              size="small"
              placeholder={t('employees-search-placeholder')}
            />
          </FilterPanel>
        </DataGridSegment>
        <DataGridSegment fill>
          <ListResult isEmpty={isEmpty} data-testid="employees-table">
            {isEmpty ? null : <EmployeesDesktopView employees={employees} />}
          </ListResult>
        </DataGridSegment>
        {isEmpty ? null : (
          <DataGridSegment>
            <Pagination
              pageIndex={page - 1}
              pageSize={take}
              pageCount={pageCount}
              onPageIndexChange={(index) => setPagination({ page: index + 1 })}
              // A new page size changes what page N holds, so start over.
              onPageSizeChange={(size) =>
                setPagination({ take: size, page: 1 })
              }
            />
          </DataGridSegment>
        )}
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
