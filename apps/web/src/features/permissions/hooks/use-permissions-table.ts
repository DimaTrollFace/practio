import { useTable } from '@tanstack/react-table';
import { PERMISSION_ROWS } from '../model/permission-rows';
import { permissionsTableFeatures } from '../model/permissions-table-features';
import {
  PERMISSION_COLUMN,
  usePermissionsColumns,
} from './use-permissions-columns';

export function usePermissionsTable() {
  const columns = usePermissionsColumns();

  return useTable({
    features: permissionsTableFeatures,
    columns,
    data: PERMISSION_ROWS,
    getRowId: (row) => row.permission,
    initialState: {
      columnPinning: { start: [PERMISSION_COLUMN], end: [] },
    },
  });
}
