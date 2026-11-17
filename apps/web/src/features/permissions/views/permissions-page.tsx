import { Typography } from '@mui/material';
import { useTranslate } from '@/shared/i18n';
import {
  DataGridContainer,
  DataGridSegment,
  HeaderSlotContent,
} from '@/shared/ui';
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
