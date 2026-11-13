import { ChevronLeft } from '@mui/icons-material';
import { IconButton } from '@mui/material';
import { useTranslate } from '@/shared/hooks/use-translate';
import { Navigation } from '../navigation';
import styles from './index.module.scss';

type NavigationRailProps = {
  collapsed: boolean;
  onToggleCollapsed: () => void;
};

export function NavigationRail({
  collapsed,
  onToggleCollapsed,
}: NavigationRailProps) {
  const { t } = useTranslate();

  return (
    <>
      <aside
        className={styles.rail}
        data-collapsed={collapsed ? 'true' : undefined}
      >
        <Navigation collapsed={collapsed} />
      </aside>
      {/* Outside the rail: its overflow clipping would cut the button in half. */}
      <IconButton
        aria-expanded={!collapsed}
        aria-label={t(collapsed ? 'nav-expand' : 'nav-collapse')}
        className={styles.toggle}
        size="small"
        onClick={onToggleCollapsed}
      >
        <ChevronLeft className={styles.chevron} />
      </IconButton>
    </>
  );
}
