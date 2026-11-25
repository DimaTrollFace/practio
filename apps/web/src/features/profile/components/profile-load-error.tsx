import { CloudOffOutlined, RefreshOutlined } from '@mui/icons-material';
import { Button } from '@mui/material';
import { PageState } from '@/shared/components/page-state';
import { useTranslate } from '@/shared/i18n';

export interface ProfileLoadErrorProps {
  /** Loads again. */
  onRetry: () => void;
}

// What the General tab shows when the signed-in user did not load. The user
// exists while signed in, so a failure may pass: it retries.
export function ProfileLoadError({ onRetry }: ProfileLoadErrorProps) {
  const { t } = useTranslate();

  return (
    <PageState
      icon={<CloudOffOutlined />}
      title={t('profile-load-failed-title')}
      description={t('profile-load-failed')}
      action={
        <Button
          onClick={onRetry}
          variant="contained"
          startIcon={<RefreshOutlined />}
          data-testid="profile-retry"
        >
          {t('retry')}
        </Button>
      }
      data-testid="profile-load-failed"
    />
  );
}
