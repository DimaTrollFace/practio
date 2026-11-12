import { yupResolver } from '@hookform/resolvers/yup';
import {
  ArrowBack,
  ArrowForward,
  LockReset,
  Mail,
  MarkEmailRead,
} from '@mui/icons-material';
import {
  Alert,
  AlertTitle,
  Button,
  Divider,
  InputAdornment,
  Link,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link as RouterLink } from 'react-router';
import { toast } from 'react-toastify';
import { routes } from '../../../app/router/routes';
import { useFieldProps } from '../../../shared/hooks/use-field-props';
import { useTranslate } from '../../../shared/hooks/use-translate';
import { Input } from '../../../shared/ui/input';
import { isRtkApiError } from '../../../shared/utils/api-helpers';
import { useForgotPasswordMutation } from '../api/session';
import {
  forgotPasswordInputDefaults,
  forgotPasswordInputSchema,
} from '../model/forgot-password-input';

const ERROR_MAPS: Record<number, string> = {
  429: 'forgot-password-too-many-requests',
};

export function ForgotPasswordPage() {
  const { t } = useTranslate();
  const [performForgotPassword] = useForgotPasswordMutation();
  const [sent, setSent] = useState(false);

  const { handleSubmit, formState, control } = useForm({
    defaultValues: forgotPasswordInputDefaults,
    resolver: yupResolver(forgotPasswordInputSchema),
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

    setSent(true);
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
        {sent ? (
          <Alert
            icon={<MarkEmailRead fontSize="inherit" />}
            severity="info"
            sx={{
              alignItems: 'flex-start',
              bgcolor: 'background.default',
              color: 'text.primary',
              '& .MuiAlert-icon': { color: 'primary.main' },
            }}
          >
            <AlertTitle>{t('forgot-password-sent-title')}</AlertTitle>
            <Typography color="text.secondary" variant="caption">
              {t('forgot-password-sent-hint')}
            </Typography>
          </Alert>
        ) : null}
        <Controller
          control={control}
          name="email"
          render={(renderProps) => {
            return (
              <Input
                {...getFieldProps(renderProps, { translateLabel: false })}
                autoComplete="email"
                disabled={formState.isSubmitting}
                disableClearable
                label={t('forgot-password-email')}
                placeholder={t('forgot-password-email-placeholder')}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Mail
                          fontSize="small"
                          sx={{ color: 'text.secondary' }}
                        />
                      </InputAdornment>
                    ),
                  },
                }}
                type="email"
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
          {t(sent ? 'forgot-password-resend' : 'forgot-password-submit')}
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
