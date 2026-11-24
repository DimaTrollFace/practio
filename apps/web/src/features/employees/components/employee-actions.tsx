import { EditOutlined } from '@mui/icons-material';
import { IconButton } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/config/routes';
import type { Employee } from '@/entities/employee';
import { EmployeeDeleteButton } from './employee-delete-button';
import styles from './employee-actions.module.scss';

export interface EmployeeActionsProps {
  employee: Employee;
}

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
      <EmployeeDeleteButton employee={employee} />
    </div>
  );
}
