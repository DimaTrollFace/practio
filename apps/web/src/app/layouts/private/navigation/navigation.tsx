import { useMemo } from 'react';
import { useTranslate } from '@/shared/i18n';
import { useHasPermission } from '@/shared/session';
import { NavigationHeader } from './header';
import { navSections, visibleNavSections } from './items';
import { NavigationSection } from './section';
import styles from './navigation.module.scss';

type NavigationProps = {
  collapsed: boolean;
  onNavigate?: () => void;
};

export function Navigation({ collapsed, onNavigate }: NavigationProps) {
  const { t } = useTranslate();
  const can = useHasPermission();
  // Recomputed only when the role changes (login, logout, role switch).
  const sections = useMemo(() => visibleNavSections(navSections, can), [can]);

  return (
    <nav aria-label={t('nav-label')} className={styles.nav}>
      <NavigationHeader collapsed={collapsed} />
      <div className={styles.sections}>
        {sections.map((section, index) => (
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
