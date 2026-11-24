import { CloudOffOutlined, RefreshOutlined } from '@mui/icons-material';
import { Button } from '@mui/material';
import { useTranslate } from '@/shared/i18n';
import { PageState } from '@/shared/components/page-state';

export interface ClinicSettingsLoadErrorProps {
  /** Loads again. */
  onRetry: () => void;
}

// What a tab shows when it could not load the settings. The clinic always has
// settings, so a failure is never "not found": it may pass, so it retries.
export function ClinicSettingsLoadError({
  onRetry,
}: ClinicSettingsLoadErrorProps) {
  const { t } = useTranslate();

  return (
    <PageState
      icon={<CloudOffOutlined />}
      title={t('clinic-settings-load-failed-title')}
      description={t('clinic-settings-load-failed')}
      action={
        <Button
          onClick={onRetry}
          variant="contained"
          startIcon={<RefreshOutlined />}
          data-testid="clinic-settings-retry"
        >
          {t('retry')}
        </Button>
      }
      data-testid="clinic-settings-load-failed"
    />
  );
}
