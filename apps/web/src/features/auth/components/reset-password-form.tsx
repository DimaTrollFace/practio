import { yupResolver } from '@hookform/resolvers/yup';
import { ArrowBack, ArrowForward, LockReset } from '@mui/icons-material';
import { Button, Divider, Link, Paper, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Controller, useForm } from 'react-hook-form';
import { Link as RouterLink } from 'react-router';
import { toast } from 'react-toastify';
import { routes } from '@/shared/config/routes';
import { useFieldProps } from '@/shared/hooks/use-field-props';
import { useTranslate } from '@/shared/i18n';
import { isRtkApiError } from '@/shared/api';
import { InputPassword } from '@/shared/components/input-password';
import { apiErrorCode } from '@/entities/session';
import { useResetPasswordMutation } from '../api/auth-api';
import {
  resetPasswordInputDefaults,
  resetPasswordInputSchema,
} from '../utils/reset-password-input';

// Built once: a new resolver each render is wasted work.
const resolver = yupResolver(resetPasswordInputSchema);

function resetPasswordErrorKey(code: number, data: unknown): string {
  if (code === 429) return 'reset-password-too-many-requests';
  if (code !== 400) return 'reset-password-failed';
  if (apiErrorCode(data) === 'PASSWORD_UNCHANGED') {
    return 'reset-password-unchanged';
  }

  return 'reset-password-invalid-token';
}

export interface ResetPasswordFormProps {
  /** The token from the reset link; empty when the link has none. */
  token: string;
  /** After the password is changed; the page decides where to go. */
  onReset: () => void;
}

export function ResetPasswordForm({ token, onReset }: ResetPasswordFormProps) {
  const { t } = useTranslate();
  const [performResetPassword] = useResetPasswordMutation();

  const { handleSubmit, formState, control } = useForm({
    defaultValues: resetPasswordInputDefaults,
    resolver,
  });

  const getFieldProps = useFieldProps();

  const onSubmit = handleSubmit(async (values) => {
    if (!token) {
      toast.error(t('reset-password-invalid-token'));
      return;
    }

    const result = await performResetPassword({
      token,
      password: values.password,
    });

    if (isRtkApiError(result)) {
      const code = Number(result.error.code);
      const data = 'data' in result.error ? result.error.data : undefined;

      toast.error(t(resetPasswordErrorKey(code, data)));
      return;
    }

    toast.success(t('reset-password-success'));
    onReset();
  });

  return (
    <Paper
      component="form"
      noValidate
      onSubmit={onSubmit}
      sx={{ p: { xs: 4, sm: 5 }, width: '100%', maxWidth: 420 }}
    >
      <Stack spacing={2.5}>
        <Stack spacing={0.5}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <Stack
              aria-hidden
              sx={{
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                width: 48,
                height: 48,
                borderRadius: 1,
                color: 'primary.main',
                bgcolor: (theme) => alpha(theme.palette.primary.main, 0.08),
              }}
            >
              <LockReset />
            </Stack>
            <Typography component="h1" variant="h3">
              {t('reset-password-title')}
            </Typography>
          </Stack>
          <Typography color="text.secondary" variant="body1">
            {t('reset-password-subtitle')}
          </Typography>
        </Stack>
        <Controller
          control={control}
          name="password"
          render={(renderProps) => {
            return (
              <InputPassword
                {...getFieldProps(renderProps, { isLabelTranslated: false })}
                autoComplete="new-password"
                data-testid="reset-password-password"
                disabled={formState.isSubmitting}
                label={t('reset-password-password')}
              />
            );
          }}
        />
        <Controller
          control={control}
          name="confirmPassword"
          render={(renderProps) => {
            return (
              <InputPassword
                {...getFieldProps(renderProps, { isLabelTranslated: false })}
                autoComplete="new-password"
                data-testid="reset-password-confirm"
                disabled={formState.isSubmitting}
                label={t('reset-password-confirm')}
              />
            );
          }}
        />
        <Button
          data-testid="reset-password-submit"
          endIcon={<ArrowForward />}
          fullWidth
          loading={formState.isSubmitting}
          sx={{ minHeight: 44 }}
          type="submit"
          variant="contained"
        >
          {t('reset-password-submit')}
        </Button>
        <Divider />
        <Link
          component={RouterLink}
          sx={{
            alignSelf: 'center',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.75,
            fontWeight: 500,
          }}
          to={routes.login.$path()}
          underline="hover"
          variant="body2"
        >
          <ArrowBack sx={{ fontSize: 18 }} />
          {t('reset-password-back')}
        </Link>
      </Stack>
    </Paper>
  );
}
