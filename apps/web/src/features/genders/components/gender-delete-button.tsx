import { DeleteOutlined } from '@mui/icons-material';
import { Button, type ButtonProps } from '@mui/material';
import clsx from 'clsx';
import { useTranslate } from '@/shared/i18n';
import { useGenderDelete } from '../hooks/use-gender-delete';
import type { Gender } from '@/entities/gender';
import styles from './gender-delete-button.module.scss';

export interface GenderDeleteButtonProps
  extends Omit<ButtonProps, 'onClick' | 'children'> {
  gender: Gender;
  /** Runs after a successful delete. */
  onDeleted?: () => void;
}

// The edit dialog's delete: a text button that asks first, like the row's.
export function GenderDeleteButton({
  gender,
  onDeleted,
  className,
  ...rest
}: GenderDeleteButtonProps) {
  const { t } = useTranslate();
  const { onDelete, dialog } = useGenderDelete({ gender, onDeleted });

  return (
    <>
      <Button
        color="error"
        startIcon={<DeleteOutlined />}
        data-testid="gender-form-delete"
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
