import { ListItemButton, ListItemIcon, Typography } from '@mui/material';
import { Link as RouterLink, useMatch } from 'react-router';
import { useTranslate } from '@/shared/hooks/use-translate';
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
  const match = useMatch({ path: item.to, end: true });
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
