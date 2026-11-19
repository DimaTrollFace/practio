import { Button, type ButtonProps } from '@mui/material';
import clsx from 'clsx';
import { useTranslate } from '@/shared/i18n';
import styles from './base-working-slot-buttons.module.scss';

/**
 * The compact, full-width footer buttons of a working-slot form. Any MUI
 * `Button` props; `children` replaces the default label.
 */
export type BaseWorkingSlotButtonProps = ButtonProps;

export function BaseWorkingSlotButtonCancel({
  children,
  className,
  ...rest
}: BaseWorkingSlotButtonProps) {
  const { t } = useTranslate();

  return (
    <Button
      variant="outlined"
      size="small"
      fullWidth
      {...rest}
      className={clsx(styles.root, className)}
    >
      {children ?? t('action-cancel')}
    </Button>
  );
}

export function BaseWorkingSlotButtonCreate({
  children,
  className,
  ...rest
}: BaseWorkingSlotButtonProps) {
  const { t } = useTranslate();

  return (
    <Button
      variant="contained"
      size="small"
      fullWidth
      {...rest}
      className={clsx(styles.root, className)}
    >
      {children ?? t('action-create')}
    </Button>
  );
}
