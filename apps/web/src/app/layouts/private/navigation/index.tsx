import { useTranslate } from '@/shared/hooks/use-translate';
import { NavigationHeader } from './header';
import { navSections } from './items';
import { NavigationSection } from './section';
import styles from './index.module.scss';

type NavigationProps = {
  collapsed: boolean;
  onNavigate?: () => void;
};

export function Navigation({ collapsed, onNavigate }: NavigationProps) {
  const { t } = useTranslate();

  return (
    <nav aria-label={t('nav-label')} className={styles.nav}>
      <NavigationHeader collapsed={collapsed} />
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
