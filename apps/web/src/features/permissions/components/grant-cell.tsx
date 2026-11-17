import { CheckOutlined, RemoveOutlined } from '@mui/icons-material';
import type { Permission, Role } from '@practio/permissions';
import { useTranslate } from '@/shared/i18n';
import styles from './grant-cell.module.scss';

type GrantCellProps = {
  role: Role;
  permission: Permission;
  granted: boolean;
};

export function GrantCell({ role, permission, granted }: GrantCellProps) {
  const { t } = useTranslate();

  return (
    <span
      className={styles.root}
      data-granted={granted}
      data-testid={`permission-${role}-${permission}`}
    >
      {granted ? (
        <CheckOutlined
          className={styles.granted}
          fontSize="small"
          titleAccess={t('permissions-granted')}
        />
      ) : (
        <RemoveOutlined
          className={styles.denied}
          fontSize="small"
          titleAccess={t('permissions-denied')}
        />
      )}
    </span>
  );
}
