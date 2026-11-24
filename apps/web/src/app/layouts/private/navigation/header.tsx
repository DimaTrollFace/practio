import { Typography } from '@mui/material';
import { useTranslate } from '@/shared/i18n';
import { PractioLogo } from '@/shared/components/practio-logo';
import styles from './header.module.scss';

type NavigationHeaderProps = {
  isCollapsed: boolean;
};

export function NavigationHeader({ isCollapsed }: NavigationHeaderProps) {
  const { t } = useTranslate();
  const collapsedAttribute = isCollapsed ? 'true' : undefined;

  return (
    <div className={styles.header} data-collapsed={collapsedAttribute}>
      <div className={styles.brand}>
        <div
          className={styles.mark}
          title={`${t('auth-layout-name')} ${t('auth-layout-badge')}`}
        >
          <PractioLogo aria-hidden className={styles.logo} />
        </div>
        <div aria-hidden={isCollapsed || undefined} className={styles.wordmark}>
          <Typography
            className={styles.name}
            component="span"
            variant="subtitle1"
          >
            {t('auth-layout-name')}
          </Typography>
          <Typography
            className={styles.badge}
            component="span"
            variant="caption"
          >
            {t('auth-layout-badge')}
          </Typography>
        </div>
      </div>
    </div>
  );
}
