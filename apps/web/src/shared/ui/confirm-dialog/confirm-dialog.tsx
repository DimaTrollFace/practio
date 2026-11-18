import {
  Alert,
  Button,
  type ButtonProps,
  Dialog,
  DialogActions,
  DialogContent,
  type DialogProps,
  DialogTitle,
  LinearProgress,
} from '@mui/material';
import clsx from 'clsx';
import type { ReactNode } from 'react';
import { useTranslate } from '@/shared/i18n';
import styles from './confirm-dialog.module.scss';

export type ConfirmDialogButtonProps = Partial<Omit<ButtonProps, 'onClick'>>;

export interface DialogConfirmProps
  extends Omit<
    Partial<DialogProps>,
    'children' | 'onClose' | 'title' | 'open'
  > {
  title?: ReactNode;
  /** The message, shown as a warning. */
  children: ReactNode;
  onAgree: () => void;
  onDecline: () => void;
  /** Backdrop click or Esc. Ignored while loading. Defaults to onDecline. */
  onClose?: () => void;
  ButtonAgreeProps?: ConfirmDialogButtonProps;
  ButtonDeclineProps?: ConfirmDialogButtonProps;
  isLoading?: boolean;
}

export function DialogConfirm({
  title,
  children,
  onAgree,
  onDecline,
  onClose = onDecline,
  ButtonAgreeProps,
  ButtonDeclineProps,
  isLoading = false,
  className,
  ...rest
}: DialogConfirmProps) {
  const { t } = useTranslate();

  const handleClose = () => {
    if (isLoading) return;

    onClose();
  };

  return (
    <Dialog
      data-testid="confirm-dialog"
      maxWidth="xs"
      fullWidth
      {...rest}
      open={true}
      className={clsx(styles.root, isLoading && styles.loading, className)}
      onClose={handleClose}
    >
      {title && <DialogTitle>{title}</DialogTitle>}
      <LinearProgress className={styles.progress} />
      <DialogContent className={styles.content}>
        <Alert severity="warning" className={styles.alert}>
          {children}
        </Alert>
      </DialogContent>
      <DialogActions>
        <Button
          data-testid="confirm-dialog-decline"
          {...ButtonDeclineProps}
          disabled={isLoading || ButtonDeclineProps?.disabled}
          onClick={onDecline}
        >
          {ButtonDeclineProps?.children ?? t('action-cancel')}
        </Button>
        <Button
          data-testid="confirm-dialog-agree"
          variant="contained"
          {...ButtonAgreeProps}
          disabled={isLoading || ButtonAgreeProps?.disabled}
          onClick={onAgree}
        >
          {ButtonAgreeProps?.children ?? t('action-confirm')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
