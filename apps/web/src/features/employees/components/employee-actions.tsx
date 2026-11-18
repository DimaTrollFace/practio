import { DeleteOutlined, EditOutlined } from '@mui/icons-material';
import { IconButton } from '@mui/material';
import clsx from 'clsx';
import { Link as RouterLink } from 'react-router';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/router';
import type { Employee } from '../types/employee';
import styles from './employee-actions.module.scss';

export interface EmployeeActionsProps {
  employee: Employee;
}

// Delete gets its handler with the delete flow.
export function EmployeeActions({ employee }: EmployeeActionsProps) {
  const { t } = useTranslate();

  return (
    <div className={styles.root}>
      <IconButton
        size="small"
        className={styles.button}
        component={RouterLink}
        to={routes.employees.detail.general.$buildPath({
          params: { id: employee.id },
        })}
        aria-label={t('employees-action-edit', { name: employee.name })}
        data-testid="employee-edit"
      >
        <EditOutlined fontSize="small" />
      </IconButton>
      <IconButton
        size="small"
        className={clsx(styles.button, styles.danger)}
        aria-label={t('employees-action-delete', { name: employee.name })}
        data-testid="employee-delete"
      >
        <DeleteOutlined fontSize="small" />
      </IconButton>
    </div>
  );
}
