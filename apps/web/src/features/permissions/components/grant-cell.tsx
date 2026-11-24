import { CheckOutlined, RemoveOutlined } from '@mui/icons-material';
import type { Permission, Role } from '@practio/permissions';
import { useTranslate } from '@/shared/i18n';
import styles from './grant-cell.module.scss';

type GrantCellProps = {
  role: Role;
  permission: Permission;
  isGranted: boolean;
};

export function GrantCell({ role, permission, isGranted }: GrantCellProps) {
  const { t } = useTranslate();

  return (
    <span
      className={styles.root}
      data-granted={isGranted}
      data-testid={`permission-${role}-${permission}`}
    >
      {isGranted ? (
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
