import { ListItemButton, ListItemIcon, Typography } from '@mui/material';
import { Link as RouterLink, useMatch } from 'react-router';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/router';
import type { NavItem } from './items';
import styles from './item.module.scss';

type NavigationItemProps = {
  item: NavItem;
  collapsed: boolean;
  onNavigate?: () => void;
};

export function NavigationItem({
  item,
  collapsed,
  onNavigate,
}: NavigationItemProps) {
  const { t } = useTranslate();
  // A section stays active on its inner pages (/employees/42/general).
  // The dashboard is the root, which would match every page, so it is exact.
  const match = useMatch({ path: item.to, end: item.to === routes.$path() });
  const label = t(item.labelKey);
  const { Icon } = item;

  return (
    <ListItemButton
      aria-current={match ? 'page' : undefined}
      className={styles.item}
      component={RouterLink}
      data-collapsed={collapsed ? 'true' : undefined}
      // The label key, not the label: copy changes must not break e2e.
      data-testid={item.labelKey}
      selected={Boolean(match)}
      title={collapsed ? label : undefined}
      to={item.to}
      onClick={onNavigate}
    >
      <ListItemIcon className={styles.itemIcon}>
        <Icon className={styles.glyph} />
      </ListItemIcon>
      <Typography
        aria-hidden={collapsed || undefined}
        className={styles.label}
        component="span"
        variant="subtitle2"
      >
        {label}
      </Typography>
    </ListItemButton>
  );
}
