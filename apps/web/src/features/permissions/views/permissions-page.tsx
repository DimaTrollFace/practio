import { Typography } from '@mui/material';
import { useTranslate } from '@/shared/i18n';
import {
  DataGridContainer,
  DataGridSegment,
} from '@/shared/components/data-grid';
import { HeaderSlotContent } from '@/shared/components/header-slot';
import { PermissionsMatrix } from '../components/permissions-matrix';

// Read-only: roles and their permissions are fixed in @practio/permissions.
export function PermissionsPage() {
  const { t } = useTranslate();

  return (
    <>
      <HeaderSlotContent>
        <Typography
          variant="h4"
          component="h1"
          noWrap
          data-testid="permissions-title"
        >
          {t('permissions-title')}
        </Typography>
      </HeaderSlotContent>
      <DataGridContainer>
        <DataGridSegment fill>
          <PermissionsMatrix />
        </DataGridSegment>
      </DataGridContainer>
    </>
  );
}
