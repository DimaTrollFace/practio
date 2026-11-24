import { AddOutlined } from '@mui/icons-material';
import { Button, Typography } from '@mui/material';
import { useTranslate } from '@/shared/i18n';
import {
  DataGridContainer,
  DataGridSegment,
} from '@/shared/components/data-grid';
import { HeaderActions } from '@/shared/components/header-actions';
import { HeaderSlotContent } from '@/shared/components/header-slot';
import { ListResult } from '@/shared/components/list-result';
import { RefreshButton } from '@/shared/components/refresh-button';
import { useOpen } from '@/shared/hooks/use-open';
import { useGendersQuery } from '../api/genders';
import { GenderFormDialog } from '../components/gender-form-dialog';
import { GendersTable } from '../components/genders-table';
import type { Gender } from '../types/gender';

// Module scope: a new `[]` each render would rebuild the table's rows.
const NO_GENDERS: Gender[] = [];

// The whole list on one page: it is short, so no filters or pagination.
// The route is for settings:manage only, so every action is allowed here.
export function GendersPage() {
  const { t } = useTranslate();
  const createDialog = useOpen();
  const { data, isFetching, isError, refetch } = useGendersQuery();
  const genders = data ?? NO_GENDERS;

  return (
    <>
      <HeaderSlotContent>
        <Typography
          variant="h4"
          component="h1"
          noWrap
          data-testid="genders-title"
        >
          {t('genders-title')}
        </Typography>
        <HeaderActions>
          <RefreshButton
            onRefresh={refetch}
            isLoading={isFetching}
            data-testid="genders-refresh"
          />
          <Button
            variant="contained"
            startIcon={<AddOutlined />}
            onClick={createDialog.onOpen}
            data-testid="genders-add"
          >
            {t('genders-add')}
          </Button>
        </HeaderActions>
      </HeaderSlotContent>
      <DataGridContainer>
        <DataGridSegment fill>
          <ListResult
            isEmpty={!isFetching && genders.length === 0}
            isLoading={isFetching}
            isError={isError}
            onRetry={refetch}
            data-testid="genders-table"
          >
            <GendersTable genders={genders} />
          </ListResult>
        </DataGridSegment>
      </DataGridContainer>
      {createDialog.isOpen && (
        <GenderFormDialog onClose={createDialog.onClose} />
      )}
    </>
  );
}
