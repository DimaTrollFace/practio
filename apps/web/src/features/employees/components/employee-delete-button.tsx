import { DeleteOutlined } from '@mui/icons-material';
import { IconButton } from '@mui/material';
import { useTranslate } from '@/shared/i18n';
import { useEmployeeDelete } from '../hooks/use-employee-delete';
import type { Employee } from '@/entities/employee';
import styles from './employee-delete-button.module.scss';

export interface EmployeeDeleteButtonProps {
  employee: Employee;
}

// The list row's delete: an icon button, disabled when deleting isn't allowed.
export function EmployeeDeleteButton({ employee }: EmployeeDeleteButtonProps) {
  const { t } = useTranslate();
  const { isDeleteAllowed, onDelete, dialog } = useEmployeeDelete({ employee });

  return (
    <>
      <IconButton
        size="small"
        className={styles.root}
        aria-label={t('employees-action-delete', { name: employee.name })}
        data-testid="employee-delete"
        disabled={!isDeleteAllowed}
        onClick={onDelete}
      >
        <DeleteOutlined fontSize="small" />
      </IconButton>
      {dialog}
    </>
  );
}
