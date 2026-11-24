import { yupResolver } from '@hookform/resolvers/yup';
import { ArrowBack, ArrowForward, LockReset } from '@mui/icons-material';
import { Button, Divider, Link, Paper, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link as RouterLink } from 'react-router';
import { toast } from 'react-toastify';
import { routes } from '@/shared/config/routes';
import { useFieldProps } from '@/shared/hooks/use-field-props';
import { useTranslate } from '@/shared/i18n';
import { isRtkApiError } from '@/shared/api';
import { useForgotPasswordMutation } from '../api/auth-api';
import {
  forgotPasswordInputDefaults,
  forgotPasswordInputSchema,
} from '../utils/forgot-password-input';
import { ForgotPasswordSentAlert } from './forgot-password-sent-alert';
import { InputEmail } from './input-email';

// Built once: a new resolver each render is wasted work.
const resolver = yupResolver(forgotPasswordInputSchema);

const ERROR_MAPS: Record<number, string> = {
  429: 'forgot-password-too-many-requests',
};

export function ForgotPasswordForm() {
  const { t } = useTranslate();
  const [performForgotPassword] = useForgotPasswordMutation();
  const [isSent, setIsSent] = useState(false);

  const { handleSubmit, formState, control } = useForm({
    defaultValues: forgotPasswordInputDefaults,
    resolver,
  });

  const getFieldProps = useFieldProps();

  const onSubmit = handleSubmit(async (values) => {
    const result = await performForgotPassword(values);

    if (isRtkApiError(result)) {
      const code = Number(result.error.code);
      const message = ERROR_MAPS[code] || 'forgot-password-failed';

      toast.error(t(message));
      return;
    }

    setIsSent(true);
  });

  return (
    <Paper
      component="form"
      // Leave email checks to Yup so the message stays translated.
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
              {t('forgot-password-title')}
            </Typography>
          </Stack>
          <Typography color="text.secondary" variant="body1">
            {t('forgot-password-subtitle')}
          </Typography>
        </Stack>
        {isSent ? <ForgotPasswordSentAlert /> : null}
        <Controller
          control={control}
          name="email"
          render={(renderProps) => {
            return (
              <InputEmail
                {...getFieldProps(renderProps, { isLabelTranslated: false })}
                autoComplete="email"
                data-testid="forgot-password-email"
                disabled={formState.isSubmitting}
                label={t('forgot-password-email')}
                placeholder={t('forgot-password-email-placeholder')}
              />
            );
          }}
        />
        <Button
          data-testid="forgot-password-submit"
          endIcon={<ArrowForward />}
          fullWidth
          loading={formState.isSubmitting}
          sx={{ minHeight: 44 }}
          type="submit"
          variant="contained"
        >
          {t(isSent ? 'forgot-password-resend' : 'forgot-password-submit')}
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
          {t('forgot-password-back')}
        </Link>
      </Stack>
    </Paper>
  );
}
