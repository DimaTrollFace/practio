import { Navigation } from '../navigation';
import styles from './rail.module.scss';

type NavigationRailProps = {
  collapsed: boolean;
  onToggleCollapsed: () => void;
};

export function NavigationRail({
  collapsed,
  onToggleCollapsed,
}: NavigationRailProps) {
  return (
    <aside
      className={styles.rail}
      data-collapsed={collapsed ? 'true' : undefined}
    >
      <Navigation collapsed={collapsed} onToggleCollapsed={onToggleCollapsed} />
    </aside>
  );
}
