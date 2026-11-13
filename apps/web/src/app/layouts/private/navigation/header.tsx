import { ChevronLeft } from '@mui/icons-material';
import { IconButton, Typography } from '@mui/material';
import { useTranslate } from '../../../../shared/hooks/use-translate';
import { PractioLogo } from '../../../../shared/ui/practio-logo';
import styles from './header.module.scss';

type NavigationHeaderProps = {
  collapsed: boolean;
  onToggleCollapsed?: () => void;
};

export function NavigationHeader({
  collapsed,
  onToggleCollapsed,
}: NavigationHeaderProps) {
  const { t } = useTranslate();
  const headerClass = onToggleCollapsed
    ? `${styles.header} ${styles.headerSpread}`
    : styles.header;

  return (
    <div
      className={headerClass}
      data-collapsed={collapsed ? 'true' : undefined}
    >
      <div className={styles.brand}>
        <div
          className={styles.mark}
          title={`${t('auth-layout-name')} ${t('auth-layout-badge')}`}
        >
          <PractioLogo aria-hidden className={styles.logo} />
        </div>
        <div aria-hidden={collapsed || undefined} className={styles.wordmark}>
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
      {onToggleCollapsed ? (
        <IconButton
          aria-expanded={!collapsed}
          aria-label={t(collapsed ? 'nav-expand' : 'nav-collapse')}
          className={styles.toggle}
          size="small"
          onClick={onToggleCollapsed}
        >
          <ChevronLeft className={styles.chevron} />
        </IconButton>
      ) : null}
    </div>
  );
}
