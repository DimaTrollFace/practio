import {
  ArrowBackOutlined,
  CloudOffOutlined,
  PersonOffOutlined,
  RefreshOutlined,
} from '@mui/icons-material';
import { Button } from '@mui/material';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/config/routes';
import { useGoBack } from '@/shared/hooks/use-go-back';
import { PageState } from '@/shared/components/page-state';

// The API answers 400 for an id that is not a UUID (a hand-edited URL) and
// 404 for one it doesn't know. Neither changes on retry.
const NOT_FOUND_CODES: readonly unknown[] = [400, 404];

export interface PatientLoadErrorProps {
  /** The query's error. */
  error: unknown;
  /** Loads again; offered only when the failure may pass. */
  onRetry: () => void;
}

// What a tab shows when it could not load its patient data.
// Not found is final, so it leads back; any other failure may pass, so it retries.
export function PatientLoadError({ error, onRetry }: PatientLoadErrorProps) {
  const { t } = useTranslate();
  const goBack = useGoBack(routes.patients.$buildPath({}));
  const isNotFound =
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    NOT_FOUND_CODES.includes(error.code);

  if (isNotFound) {
    return (
      <PageState
        icon={<PersonOffOutlined />}
        title={t('patient-not-found-title')}
        description={t('patient-not-found')}
        action={
          <Button
            onClick={goBack}
            variant="outlined"
            startIcon={<ArrowBackOutlined />}
            data-testid="patient-not-found-back"
          >
            {t('patient-back')}
          </Button>
        }
        data-testid="patient-not-found"
      />
    );
  }

  return (
    <PageState
      icon={<CloudOffOutlined />}
      title={t('patient-load-failed-title')}
      description={t('patient-load-failed')}
      action={
        <Button
          onClick={onRetry}
          variant="contained"
          startIcon={<RefreshOutlined />}
          data-testid="patient-retry"
        >
          {t('retry')}
        </Button>
      }
      data-testid="patient-load-failed"
    />
  );
}
