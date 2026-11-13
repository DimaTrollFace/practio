import { useTranslate } from '../../../../shared/hooks/use-translate';
import { NavigationHeader } from './header';
import { navSections } from './items';
import { NavigationSection } from './section';
import styles from './index.module.scss';

type NavigationProps = {
  collapsed: boolean;
  onToggleCollapsed?: () => void;
  onNavigate?: () => void;
};

export function Navigation({
  collapsed,
  onToggleCollapsed,
  onNavigate,
}: NavigationProps) {
  const { t } = useTranslate();

  return (
    <nav aria-label={t('nav-label')} className={styles.nav}>
      <NavigationHeader
        collapsed={collapsed}
        onToggleCollapsed={onToggleCollapsed}
      />
      <div className={styles.sections}>
        {navSections.map((section, index) => (
          <NavigationSection
            key={section.labelKey}
            collapsed={collapsed}
            items={section.items}
            labelKey={section.labelKey}
            showDivider={index > 0}
            onNavigate={onNavigate}
          />
        ))}
      </div>
    </nav>
  );
}
