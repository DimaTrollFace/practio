import { yupResolver } from '@hookform/resolvers/yup';
import { Button, Grid, Typography } from '@mui/material';
import { useId } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { apiErrorCode } from '@/entities/session';
import { isRtkApiError } from '@/shared/api';
import { InnerPageFooter } from '@/shared/components/inner-page';
import { InputPassword } from '@/shared/components/input-password';
import { UnsavedChangesGuard } from '@/shared/components/unsaved-changes-guard';
import { useFieldProps } from '@/shared/hooks/use-field-props';
import { useTranslate } from '@/shared/i18n';
import { useChangePasswordMutation } from '../api/profile-api';
import {
  changePasswordInputDefaults,
  changePasswordInputSchema,
} from '../utils/change-password-input';
import styles from './profile-security-form.module.scss';

// Built once: a new resolver each render is wasted work.
const resolver = yupResolver(changePasswordInputSchema);

const TOO_MANY_REQUESTS = 429;

// Changes the signed-in user's password. The API signs out every other
// device; this one stays signed in.
export function ProfileSecurityForm() {
  const { t } = useTranslate();
  const getFieldProps = useFieldProps();
  const [changePassword] = useChangePasswordMutation();
  // The footer renders outside the <form>; `form` links the submit button.
  const formId = useId();

  const { control, handleSubmit, formState, reset, setError } = useForm({
    defaultValues: changePasswordInputDefaults,
    resolver,
  });
  const isLocked = formState.isSubmitting;

  const submit = handleSubmit(async (values) => {
    const result = await changePassword({
      currentPassword: values.currentPassword,
      newPassword: values.newPassword,
    });

    if (!isRtkApiError(result)) {
      // Nothing is kept: the fields hold passwords.
      reset(changePasswordInputDefaults);
      toast.success(t('profile-password-changed'));
      return;
    }

    const status = Number(result.error.code);
    const data = 'data' in result.error ? result.error.data : undefined;
    const code = apiErrorCode(data);

    if (code === 'INVALID_CURRENT_PASSWORD') {
      setError('currentPassword', {
        type: 'server',
        message: 'profile-current-password-wrong',
      });
      return;
    }
    if (code === 'PASSWORD_UNCHANGED') {
      setError('newPassword', {
        type: 'server',
        message: 'profile-password-unchanged',
      });
      return;
    }

    const isTooManyRequests = status === TOO_MANY_REQUESTS;
    const failureKey = isTooManyRequests
      ? 'profile-password-too-many-requests'
      : 'profile-password-change-failed';
    toast.error(t(failureKey));
  });

  return (
    <form
      id={formId}
      className={styles.root}
      // Leave checks to Yup so the messages stay translated.
      noValidate
      onSubmit={submit}
      data-testid="profile-security-form"
    >
      <UnsavedChangesGuard isBlocking={formState.isDirty} />
      <div className={styles.heading}>
        <Typography variant="h6" component="h2">
          {t('profile-password-section')}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {t('profile-password-hint')}
        </Typography>
      </div>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Controller
            control={control}
            name="currentPassword"
            render={(renderProps) => (
              <InputPassword
                {...getFieldProps(renderProps)}
                readOnly={isLocked}
                required
                autoComplete="current-password"
                data-testid="profile-current-password"
              />
            )}
          />
        </Grid>
      </Grid>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Controller
            control={control}
            name="newPassword"
            render={(renderProps) => (
              <InputPassword
                {...getFieldProps(renderProps)}
                readOnly={isLocked}
                required
                autoComplete="new-password"
                data-testid="profile-new-password"
              />
            )}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Controller
            control={control}
            name="confirmPassword"
            render={(renderProps) => (
              <InputPassword
                {...getFieldProps(renderProps)}
                readOnly={isLocked}
                required
                autoComplete="new-password"
                data-testid="profile-confirm-password"
              />
            )}
          />
        </Grid>
      </Grid>
      <InnerPageFooter>
        {/* `offset: 'auto'` pushes the button to the right from sm up. */}
        <Grid container spacing={1.2} sx={{ width: '100%' }}>
          <Grid size={{ xs: 12, sm: 'auto' }} offset={{ sm: 'auto' }}>
            <Button
              fullWidth
              type="submit"
              form={formId}
              variant="contained"
              loading={isLocked}
              data-testid="profile-password-submit"
            >
              {t('profile-password-submit')}
            </Button>
          </Grid>
        </Grid>
      </InnerPageFooter>
    </form>
  );
}
