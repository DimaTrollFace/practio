import { yupResolver } from '@hookform/resolvers/yup';
import { ArrowBack, ArrowForward, LockReset } from '@mui/icons-material';
import { Button, Divider, Link, Paper, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Controller, useForm } from 'react-hook-form';
import { useTypedSearchParams } from 'react-router-typesafe-routes';
import { Link as RouterLink, useNavigate } from 'react-router';
import { toast } from 'react-toastify';
import { routes } from '../../../app/router/routes';
import { useFieldProps } from '../../../shared/hooks/use-field-props';
import { useTranslate } from '../../../shared/hooks/use-translate';
import { isRtkApiError } from '../../../shared/utils/api-helpers';
import { useResetPasswordMutation } from '../api/session';
import { InputPassword } from '../components/input-password';
import {
  resetPasswordInputDefaults,
  resetPasswordInputSchema,
} from '../model/reset-password-input';

const UNCHANGED_PASSWORD_MESSAGE = 'Choose a different password.';

function resetPasswordErrorKey(code: number, data: unknown): string {
  if (code === 429) return 'reset-password-too-many-requests';
  if (code !== 400) return 'reset-password-failed';

  if (!data || typeof data !== 'object' || !('message' in data)) {
    return 'reset-password-invalid-token';
  }

  if (data.message === UNCHANGED_PASSWORD_MESSAGE) {
    return 'reset-password-unchanged';
  }

  return 'reset-password-invalid-token';
}

export function ResetPasswordPage() {
  const { t } = useTranslate();
  const navigate = useNavigate();
  const [{ token: rawToken }] = useTypedSearchParams(routes.resetPassword);
  const token = rawToken?.trim() ?? '';
  const [performResetPassword] = useResetPasswordMutation();

  const { handleSubmit, formState, control } = useForm({
    defaultValues: resetPasswordInputDefaults,
    resolver: yupResolver(resetPasswordInputSchema),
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
    navigate(routes.login.$path());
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
                {...getFieldProps(renderProps, { translateLabel: false })}
                autoComplete="new-password"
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
                {...getFieldProps(renderProps, { translateLabel: false })}
                autoComplete="new-password"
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
