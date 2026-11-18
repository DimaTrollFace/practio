import { SearchOffOutlined } from '@mui/icons-material';
import { useTranslate } from '@/shared/i18n';
import { PageState, type PageStateProps } from '../page-state';

export type ListResultEmptyProps = Partial<PageStateProps>;

// A list with no rows: the same state view as an empty or failed page,
// with list defaults ("No results", change the filters).
export const ListResultEmpty = ({
  icon = <SearchOffOutlined />,
  title,
  description,
  'data-testid': testId = 'list-result-empty',
  ...rest
}: ListResultEmptyProps) => {
  const { t } = useTranslate();

  return (
    <PageState
      {...rest}
      icon={icon}
      title={title ?? t('list-empty-title')}
      description={description ?? t('list-empty-subtitle')}
      data-testid={testId}
    />
  );
};
