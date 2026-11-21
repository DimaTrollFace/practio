import { CloudOffOutlined, RefreshOutlined } from '@mui/icons-material';
import { Button } from '@mui/material';
import { useTranslate } from '@/shared/i18n';
import { PageState } from '@/shared/ui';

export interface GendersLoadErrorProps {
  /** Loads again. */
  onRetry: () => void;
}

// What the page shows when the list could not load, instead of an empty list.
export function GendersLoadError({ onRetry }: GendersLoadErrorProps) {
  const { t } = useTranslate();

  return (
    <PageState
      icon={<CloudOffOutlined />}
      title={t('genders-load-failed-title')}
      description={t('genders-load-failed')}
      action={
        <Button
          onClick={onRetry}
          variant="contained"
          startIcon={<RefreshOutlined />}
          data-testid="genders-retry"
        >
          {t('retry')}
        </Button>
      }
      data-testid="genders-load-failed"
    />
  );
}
