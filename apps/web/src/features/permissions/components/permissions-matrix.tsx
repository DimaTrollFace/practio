import { CheckOutlined, RemoveOutlined } from '@mui/icons-material';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from '@mui/material';
import { hasPermission, PERMISSIONS, ROLES } from '@practio/permissions';
import { useTranslate } from '@/shared/i18n';
import styles from './permissions-matrix.module.scss';

export function PermissionsMatrix() {
  const { t } = useTranslate();

  return (
    <div className={styles.root}>
      <Table stickyHeader size="small" data-testid="permissions-matrix">
        <TableHead>
          <TableRow>
            <TableCell>{t('permissions-column-permission')}</TableCell>
            {ROLES.map((role) => (
              <TableCell key={role} align="center">
                {t(`role-${role}`)}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {PERMISSIONS.map((permission) => (
            <TableRow key={permission}>
              <TableCell component="th" scope="row">
                {t(`permission-${permission}`)}
              </TableCell>
              {ROLES.map((role) => {
                const granted = hasPermission(role, permission);

                return (
                  <TableCell
                    key={role}
                    align="center"
                    data-testid={`permission-${role}-${permission}`}
                    data-granted={granted}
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
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
