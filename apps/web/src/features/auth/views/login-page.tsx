import { yupResolver } from '@hookform/resolvers/yup';
import { Typography, Paper, Box, Button, Stack } from '@mui/material';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { setAccessToken } from '../../../shared/api/base';
import { useFieldProps } from '../../../shared/hooks/use-field-props';
import { useTranslate } from '../../../shared/hooks/use-translate';
import { Input } from '../../../shared/ui/input';
import { loginInputDefaults, loginInputSchema } from '../model/login-input';
import { useLoginMutation, useLazyCurrentUserQuery } from '../api/session';
import { isRtkApiError } from '../../../shared/utils/api-helpers';
import { useNavigate } from 'react-router';
import { routes } from '../../../app/router';

const ERROR_MAPS: Record<number, string> = {
  401: 'login.invalid-credentials',
  429: 'login.too-many-requests',
};

export function LoginPage() {
  const { t } = useTranslate();
  const navigate = useNavigate();
  const [performLogin] = useLoginMutation();
  const [performCurrentUser] = useLazyCurrentUserQuery();

  const { handleSubmit, formState, control } = useForm({
    defaultValues: loginInputDefaults,
    resolver: yupResolver(loginInputSchema),
  });

  const getFieldProps = useFieldProps();

  const onSubmit = handleSubmit(async (values) => {
    const resultLogin = await performLogin(values);

    if (isRtkApiError(resultLogin)) {
      const code = Number(resultLogin.error.code);

      const message = ERROR_MAPS[code] || 'login.failed';

      toast.error(t(message));
      return;
    }

    setAccessToken(resultLogin.data.accessToken);

    const resultCurrentUser = await performCurrentUser();

    if (isRtkApiError(resultCurrentUser)) {
      const code = Number(resultCurrentUser.error.code);

      const message = ERROR_MAPS[code] || 'login.failed';

      toast.error(t(message));
      return;
    }

    navigate(routes.$path());
  });

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        p: 2,
      }}
    >
      <Paper
        component="form"
        onSubmit={onSubmit}
        sx={{ p: 4, width: '100%', maxWidth: 400 }}
      >
        <Stack spacing={2}>
          <Typography component="h1" variant="h2">
            {t('login.title')}
          </Typography>
          <Controller
            control={control}
            name="email"
            render={(renderProps) => {
              return (
                <Input
                  {...getFieldProps(renderProps)}
                  type="email"
                  autoComplete="email"
                />
              );
            }}
          />
          <Controller
            name="password"
            control={control}
            render={(renderProps) => {
              return (
                <Input
                  {...getFieldProps(renderProps)}
                  type="password"
                  autoComplete="current-password"
                />
              );
            }}
          />
          <Button
            loading={formState.isSubmitting}
            type="submit"
            variant="contained"
          >
            {t('login.submit')}
          </Button>
        </Stack>
      </Paper>
    </Box>
  );
}

export default LoginPage;
