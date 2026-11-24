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

const NOT_FOUND = 404;

export interface EmployeeLoadErrorProps {
  /** The query's error. */
  error: unknown;
  /** Loads again; offered only when the failure may pass. */
  onRetry: () => void;
}

// What a tab shows when it could not load its employee data.
// Not found is final, so it leads back; any other failure may pass, so it retries.
export function EmployeeLoadError({ error, onRetry }: EmployeeLoadErrorProps) {
  const { t } = useTranslate();
  const goBack = useGoBack(routes.employees.$buildPath({}));
  const isNotFound =
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === NOT_FOUND;

  if (isNotFound) {
    return (
      <PageState
        icon={<PersonOffOutlined />}
        title={t('employee-not-found-title')}
        description={t('employee-not-found')}
        action={
          <Button
            onClick={goBack}
            variant="outlined"
            startIcon={<ArrowBackOutlined />}
            data-testid="employee-not-found-back"
          >
            {t('employee-back')}
          </Button>
        }
        data-testid="employee-not-found"
      />
    );
  }

  return (
    <PageState
      icon={<CloudOffOutlined />}
      title={t('employee-load-failed-title')}
      description={t('employee-load-failed')}
      action={
        <Button
          onClick={onRetry}
          variant="contained"
          startIcon={<RefreshOutlined />}
          data-testid="employee-retry"
        >
          {t('retry')}
        </Button>
      }
      data-testid="employee-load-failed"
    />
  );
}
