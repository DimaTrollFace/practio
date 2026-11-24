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
  PatientsDataProvider,
  PatientsDesktopView,
  PatientsFilters,
  PatientsMobileView,
  usePatientsList,
} from '@/features/patients';

function PatientsView() {
  const { t } = useTranslate();
  const checkIsPermitted = useCheckPermission();
  const {
    patients,
    total,
    isEmpty,
    isFetching,
    isError,
    refetch,
    pagination: { page, take },
    setPagination,
  } = usePatientsList();

  // A table needs width; small screens get one card per patient.
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const View = isMobile ? PatientsMobileView : PatientsDesktopView;

  const add = checkIsPermitted(Permission.PatientsWrite) ? (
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
        <DataGridSegment isFilling>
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
