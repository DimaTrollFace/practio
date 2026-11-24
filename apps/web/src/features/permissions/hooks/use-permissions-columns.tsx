import { Typography } from '@mui/material';
import { ROLES } from '@practio/permissions';
import { createColumnHelper } from '@tanstack/react-table';
import { useMemo } from 'react';
import { useTranslate } from '@/shared/i18n';
import { GrantCell } from '../components/grant-cell';
import type { PermissionRow } from '../utils/permission-rows';
import { permissionsTableFeatures } from '../constants/permissions-table-features';

export const PERMISSION_COLUMN = 'permission';

const helper = createColumnHelper<
  typeof permissionsTableFeatures,
  PermissionRow
>();

// One column for the permission name, then one per role, in ROLES order.
// Rebuilt only when the language changes, so the table keeps stable columns.
export function usePermissionsColumns() {
  const { t } = useTranslate();

  return useMemo(
    () =>
      helper.columns([
        helper.accessor(PERMISSION_COLUMN, {
          header: t('permissions-column-permission'),
          size: 240,
          enableSorting: false,
          cell: (info) => (
            <Typography component="span" variant="subtitle1" noWrap>
              {t(`permission-${info.getValue()}`)}
            </Typography>
          ),
        }),
        ...ROLES.map((role) =>
          helper.accessor((row) => row.grants[role], {
            id: role,
            header: t(`role-${role}`),
            enableSorting: false,
            cell: (info) => (
              <GrantCell
                role={role}
                permission={info.row.original.permission}
                isGranted={info.getValue()}
              />
            ),
          }),
        ),
      ]),
    [t],
  );
}
