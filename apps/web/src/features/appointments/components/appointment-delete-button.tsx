import { DeleteOutlined } from '@mui/icons-material';
import { Button, type ButtonProps } from '@mui/material';
import clsx from 'clsx';
import { useTranslate } from '@/shared/i18n';
import { useAppointmentDelete } from '../hooks/use-appointment-delete';
import type { Appointment } from '../types/appointment';
import styles from './appointment-delete-button.module.scss';

export interface AppointmentDeleteButtonProps
  extends Omit<ButtonProps, 'onClick' | 'children'> {
  appointment: Appointment;
  /** Runs after a successful delete. */
  onDeleted?: () => void;
}

// The edit dialog's delete: a text button that asks first.
export function AppointmentDeleteButton({
  appointment,
  onDeleted,
  className,
  ...rest
}: AppointmentDeleteButtonProps) {
  const { t } = useTranslate();
  const { onDelete, dialog } = useAppointmentDelete({ appointment, onDeleted });

  return (
    <>
      <Button
        color="error"
        startIcon={<DeleteOutlined />}
        data-testid="appointment-form-delete"
        {...rest}
        className={clsx(styles.root, className)}
        onClick={onDelete}
      >
        {t('action-delete')}
      </Button>
      {dialog}
    </>
  );
}
