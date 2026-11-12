import { MarkEmailRead } from '@mui/icons-material';
import { Alert, AlertTitle, Typography } from '@mui/material';
import { useTranslate } from '../../../../shared/hooks/use-translate';

export function ForgotPasswordSentAlert() {
  const { t } = useTranslate();

  return (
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
  );
}
