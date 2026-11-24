import { SearchOffOutlined } from '@mui/icons-material';
import { useTranslate } from '@/shared/i18n';
import { PageState, type PageStateProps } from '@/shared/components/page-state';

export type ListResultEmptyProps = Partial<PageStateProps>;

// A list with no rows: the same state view as an empty or failed page,
// with list defaults ("No results", change the filters).
export const ListResultEmpty = ({
  icon = <SearchOffOutlined />,
  title,
  description,
  ...rest
}: ListResultEmptyProps) => {
  const { t } = useTranslate();

  return (
    <PageState
      data-testid="list-result-empty"
      {...rest}
      icon={icon}
      title={title ?? t('list-empty-title')}
      description={description ?? t('list-empty-subtitle')}
    />
  );
};
