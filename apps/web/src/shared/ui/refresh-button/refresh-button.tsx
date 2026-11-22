import { RefreshOutlined } from '@mui/icons-material';
import { Button, type ButtonProps } from '@mui/material';
import { useTranslate } from '@/shared/i18n';

/** Any `Button` props, plus what to reload and whether it is loading. */
export type RefreshButtonProps = Omit<ButtonProps, 'onClick' | 'children'> & {
  /** Loads the data again, keeping the current filters, page and sort. */
  onRefresh: () => void;
  /** A load is in flight: the button is disabled so clicks don't pile up. */
  isLoading?: boolean;
};

// Reloads what a page shows, e.g. to see changes made by someone else.
export function RefreshButton({
  onRefresh,
  isLoading = false,
  disabled,
  ...rest
}: RefreshButtonProps) {
  const { t } = useTranslate();

  return (
    <Button
      variant="outlined"
      startIcon={<RefreshOutlined />}
      data-testid="refresh-button"
      {...rest}
      disabled={disabled || isLoading}
      onClick={onRefresh}
    >
      {t('refresh')}
    </Button>
  );
}
