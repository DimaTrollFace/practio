import { List, Typography } from '@mui/material';
import { useTranslate } from '../../../../shared/hooks/use-translate';
import { NavigationItem } from './item';
import type { NavItem } from './items';
import styles from './section.module.scss';

type NavigationSectionProps = {
  labelKey: string;
  items: NavItem[];
  collapsed: boolean;
  showDivider: boolean;
  onNavigate?: () => void;
};

export function NavigationSection({
  labelKey,
  items,
  collapsed,
  showDivider,
  onNavigate,
}: NavigationSectionProps) {
  const { t } = useTranslate();

  return (
    <div>
      {showDivider ? <div className={styles.divider} /> : null}
      <Typography
        aria-hidden={collapsed || undefined}
        className={styles.sectionLabel}
        data-collapsed={collapsed ? 'true' : undefined}
        component="p"
        variant="caption"
      >
        {t(labelKey)}
      </Typography>
      <List className={styles.list} disablePadding>
        {items.map((item) => (
          <NavigationItem
            key={item.labelKey}
            collapsed={collapsed}
            item={item}
            onNavigate={onNavigate}
          />
        ))}
      </List>
    </div>
  );
}
