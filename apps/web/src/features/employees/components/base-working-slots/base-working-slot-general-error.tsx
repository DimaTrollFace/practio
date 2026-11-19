import { Alert, Collapse } from '@mui/material';
import { useFormContext } from 'react-hook-form';
import { useTranslate } from '@/shared/i18n';
import styles from './base-working-slot-general-error.module.scss';

/**
 * The form-wide error of a working-slot form, from react-hook-form's `root`:
 * `setError('root', { message })` shows that message, translated by the
 * caller; `setError('root.server', …)` or an empty message shows a generic
 * "couldn't save" text.
 */
export function BaseWorkingSlotGeneralError() {
  const { t } = useTranslate();
  const {
    formState: { errors },
  } = useFormContext();
  const error = errors.root;

  return (
    <Collapse in={Boolean(error)}>
      <Alert
        severity="error"
        data-testid="base-working-slot-general-error"
        classes={{
          root: styles.root,
          icon: styles.icon,
          message: styles.message,
        }}
      >
        {error?.message || t('employee-schedule-save-failed')}
      </Alert>
    </Collapse>
  );
}
