import { DeleteOutlined, EditOutlined } from '@mui/icons-material';
import { IconButton } from '@mui/material';
import clsx from 'clsx';
import { useTranslate } from '@/shared/i18n';
import type { Employee } from '../types/employee';
import styles from './employee-actions.module.scss';

export interface EmployeeActionsProps {
  employee: Employee;
}

// Handlers come with the edit and delete flows.
export function EmployeeActions({ employee }: EmployeeActionsProps) {
  const { t } = useTranslate();

  return (
    <div className={styles.root}>
      <IconButton
        size="small"
        className={styles.button}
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
