import { DataTable } from '@/shared/components/table';
import { usePermissionsTable } from '../hooks/use-permissions-table';
import styles from './permissions-matrix.module.scss';

// Rows are permissions, columns are roles; read-only.
export function PermissionsMatrix() {
  const table = usePermissionsTable();

  return (
    <div className={styles.root} data-testid="permissions-matrix">
      <DataTable table={table} />
    </div>
  );
}
