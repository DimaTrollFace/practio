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
import { usePatientsQuery } from '../api/patients';
import { PatientsDataProvider } from '../components/patients-data-provider';
import { PatientsDesktopView } from '../components/patients-desktop-view';
import { PatientsFilters } from '../components/patients-filters';
import { PatientsMobileView } from '../components/patients-mobile-view';
import {
  type PatientsListFilters,
  toPatientsSort,
} from '../model/patients-list-params';

function PatientsView() {
  const { t } = useTranslate();
  const hasPermission = useHasPermission();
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

  // A table needs width; small screens get one card per patient.
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const View = isMobile ? PatientsMobileView : PatientsDesktopView;

  const add = hasPermission(Permission.PatientsWrite) ? (
    <Button
      component={RouterLink}
      to={routes.patients.new.$buildPath({})}
      variant="contained"
      startIcon={<AddOutlined />}
      data-testid="patients-add"
    >
      {t('patients-add')}
    </Button>
  ) : null;

  return (
    <>
      <HeaderSlotContent>
        <Typography
          variant="h4"
          component="h1"
          noWrap
          data-testid="patients-title"
        >
          {t('patients-title')}
        </Typography>
        <HeaderActions>
          <RefreshButton
            onRefresh={refetch}
            isLoading={isFetching}
            data-testid="patients-refresh"
          />
          {add}
        </HeaderActions>
      </HeaderSlotContent>
      <DataGridContainer>
        <DataGridSegment>
          <PatientsFilters isLoading={isFetching} />
        </DataGridSegment>
        <DataGridSegment fill>
          <ListResult
            isEmpty={isEmpty}
            isLoading={isFetching}
            isError={isError}
            onRetry={refetch}
            data-testid="patients-table"
          >
            <View patients={patients} />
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

export function PatientsPage() {
  return (
    <PatientsDataProvider>
      <PatientsView />
    </PatientsDataProvider>
  );
}
