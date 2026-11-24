import { CloudOffOutlined, RefreshOutlined } from '@mui/icons-material';
import { Button } from '@mui/material';
import { useTranslate } from '@/shared/i18n';
import { PageState, type PageStateProps } from '@/shared/components/page-state';

export type ListResultErrorProps = Partial<PageStateProps> & {
  /** Loads again; without it (and without `action`) no button is shown. */
  onRetry?: () => void;
};

// A list that failed to load: the same state view as an empty or failed page,
// with list defaults ("Couldn't load the list", Retry).
export const ListResultError = ({
  icon = <CloudOffOutlined />,
  title,
  description,
  action,
  onRetry,
  ...rest
}: ListResultErrorProps) => {
  const { t } = useTranslate();

  const retry = onRetry ? (
    <Button
      onClick={onRetry}
      variant="contained"
      startIcon={<RefreshOutlined />}
      data-testid="list-result-retry"
    >
      {t('retry')}
    </Button>
  ) : undefined;

  return (
    <PageState
      data-testid="list-result-error"
      {...rest}
      icon={icon}
      title={title ?? t('list-error-title')}
      description={description ?? t('list-error-subtitle')}
      action={action ?? retry}
    />
  );
};
