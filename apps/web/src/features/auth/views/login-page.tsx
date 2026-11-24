import { yupResolver } from '@hookform/resolvers/yup';
import { Button, Link, Paper, Stack, Typography } from '@mui/material';
import { Controller, useForm } from 'react-hook-form';
import { Link as RouterLink, useNavigate } from 'react-router';
import { toast } from 'react-toastify';
import { routes } from '@/shared/config/routes';
import { isRtkApiError, setAccessToken } from '@/shared/api';
import { useFieldProps } from '@/shared/hooks/use-field-props';
import { useTranslate } from '@/shared/i18n';
import { useLazyCurrentUserQuery } from '@/shared/session';
import { useLoginMutation } from '../api/auth';
import { InputEmail } from '../components/input-email';
import { InputPassword } from '../components/input-password';
import { loginInputDefaults, loginInputSchema } from '../model/login-input';

// Built once: a new resolver each render is wasted work.
const resolver = yupResolver(loginInputSchema);

const ERROR_MAPS: Record<number, string> = {
  401: 'login-invalid-credentials',
  429: 'login-too-many-requests',
};

export function LoginPage() {
  const { t } = useTranslate();
  const navigate = useNavigate();
  const [performLogin] = useLoginMutation();
  const [performCurrentUser] = useLazyCurrentUserQuery();

  const { handleSubmit, formState, control } = useForm({
    defaultValues: loginInputDefaults,
    resolver,
  });

  const getFieldProps = useFieldProps();

  const onSubmit = handleSubmit(async (values) => {
    const resultLogin = await performLogin(values);

    if (isRtkApiError(resultLogin)) {
      const code = Number(resultLogin.error.code);

      const message = ERROR_MAPS[code] || 'login-failed';

      toast.error(t(message));
      return;
    }

    setAccessToken(resultLogin.data.accessToken);

    const resultCurrentUser = await performCurrentUser();

    if (isRtkApiError(resultCurrentUser)) {
      const code = Number(resultCurrentUser.error.code);

      const message = ERROR_MAPS[code] || 'login-failed';

      toast.error(t(message));
      return;
    }

    navigate(routes.$path());
  });

  return (
    <Paper
      component="form"
      // Leave email checks to Yup so the message stays translated.
      noValidate
      onSubmit={onSubmit}
      sx={{ p: { xs: 4, sm: 5 }, width: '100%', maxWidth: 400 }}
    >
      <Stack spacing={2.5}>
        <Stack spacing={0.5}>
          <Typography component="h1" variant="h3">
            {t('login-title')}
          </Typography>
          <Typography color="text.secondary" variant="body1">
            {t('login-subtitle')}
          </Typography>
        </Stack>
        <Controller
          control={control}
          name="email"
          render={(renderProps) => {
            return (
              <InputEmail
                {...getFieldProps(renderProps, { translateLabel: false })}
                disabled={formState.isSubmitting}
                autoComplete="email"
                data-testid="login-email"
                label={t('login-email')}
                placeholder={t('login-email-placeholder')}
              />
            );
          }}
        />
        <Controller
          name="password"
          control={control}
          render={(renderProps) => {
            return (
              <InputPassword
                {...getFieldProps(renderProps, { translateLabel: false })}
                disabled={formState.isSubmitting}
                autoComplete="current-password"
                data-testid="login-password"
                label={t('login-password')}
              />
            );
          }}
        />
        <Link
          component={RouterLink}
          data-testid="login-forgot-password"
          sx={{ alignSelf: 'flex-end', fontWeight: 500 }}
          to={routes.forgotPassword.$path()}
          underline="hover"
          variant="body2"
        >
          {t('login-forgot-password')}
        </Link>
        <Button
          data-testid="login-submit"
          fullWidth
          loading={formState.isSubmitting}
          sx={{ minHeight: 40 }}
          type="submit"
          variant="contained"
        >
          {t('login-submit')}
        </Button>
        <Typography
          color="text.secondary"
          sx={{ textAlign: 'center' }}
          variant="caption"
        >
          {t('login-access-limited')}
        </Typography>
      </Stack>
    </Paper>
  );
}

export default LoginPage;
