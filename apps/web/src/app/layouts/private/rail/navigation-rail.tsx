import { ChevronLeft } from '@mui/icons-material';
import { IconButton } from '@mui/material';
import { useTranslate } from '@/shared/i18n';
import { Navigation } from '../navigation';
import styles from './navigation-rail.module.scss';

type NavigationRailProps = {
  isCollapsed: boolean;
  onToggleCollapsed: () => void;
};

export function NavigationRail({
  isCollapsed,
  onToggleCollapsed,
}: NavigationRailProps) {
  const { t } = useTranslate();
  const collapsedAttribute = isCollapsed ? 'true' : undefined;
  const toggleLabelKey = isCollapsed ? 'nav-expand' : 'nav-collapse';

  return (
    <>
      <aside
        className={styles.rail}
        data-collapsed={collapsedAttribute}
        data-testid="nav-rail"
      >
        <Navigation isCollapsed={isCollapsed} />
      </aside>
      {/* Outside the rail: its overflow clipping would cut the button in half. */}
      <IconButton
        aria-expanded={!isCollapsed}
        aria-label={t(toggleLabelKey)}
        className={styles.toggle}
        data-testid="nav-rail-toggle"
        size="small"
        onClick={onToggleCollapsed}
      >
        <ChevronLeft className={styles.chevron} />
      </IconButton>
    </>
  );
}
