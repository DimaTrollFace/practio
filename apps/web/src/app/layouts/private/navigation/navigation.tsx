import { useMemo } from 'react';
import { List, Typography } from '@mui/material';
import { useTranslate } from '@/shared/i18n';
import { useCheckPermission } from '@/entities/session';
import {
  NavigationItem,
  NavigationItemOption,
} from '@/shared/components/navigation-item';
import { routes } from '@/shared/config/routes';
import {
  BadgeOutlined,
  CalendarTodayOutlined,
  DashboardOutlined,
  PersonalInjuryOutlined,
  SettingsOutlined,
  ShieldOutlined,
} from '@mui/icons-material';
import { NavigationHeader } from './header';
import { filterByPermission } from './filter-by-permission';
import styles from './navigation.module.scss';

type NavigationProps = {
  isCollapsed: boolean;
  onNavigate?: () => void;
};

type NavigationGroupProps = {
  title: string;
  navigations: Array<NavigationItemOption>;
  isCollapsed: boolean;
  onNavigate?: () => void;
};

function NavigationGroup({
  title,
  navigations,
  isCollapsed,
  onNavigate,
}: NavigationGroupProps) {
  const isHiddenWhenCollapsed = isCollapsed ? true : undefined;
  const collapsedAttribute = isCollapsed ? 'true' : undefined;

  return (
    <div className={styles.group}>
      <Typography
        aria-hidden={isHiddenWhenCollapsed}
        className={styles.groupTitle}
        component="p"
        data-collapsed={collapsedAttribute}
        variant="caption"
      >
        {title}
      </Typography>
      <List className={styles.list} disablePadding>
        {navigations.map((item, index) => (
          <NavigationItem
            key={index}
            {...item}
            isCollapsed={isCollapsed}
            level={1}
            onNavigate={onNavigate}
          />
        ))}
      </List>
    </div>
  );
}

export function Navigation({ isCollapsed, onNavigate }: NavigationProps) {
  const { t } = useTranslate();
  const checkIsPermitted = useCheckPermission();

  const groups = useMemo(() => {
    const main: Array<NavigationItemOption> = [
      {
        title: t('nav-dashboard'),
        testId: 'nav-dashboard',
        to: routes.$path(),
        Icon: <DashboardOutlined />,
      },
      {
        title: t('nav-patients'),
        testId: 'nav-patients',
        to: routes.patients.$path(),
        Icon: <PersonalInjuryOutlined />,
      },
      {
        title: t('nav-calendar'),
        testId: 'nav-calendar',
        to: routes.calendar.$path(),
        Icon: <CalendarTodayOutlined />,
      },
      {
        title: t('nav-employees'),
        testId: 'nav-employees',
        to: routes.employees.$path(),
        Icon: <BadgeOutlined />,
      },
    ];
    const system: Array<NavigationItemOption> = [
      {
        title: t('nav-settings'),
        testId: 'nav-settings',
        Icon: <SettingsOutlined />,
        options: [
          {
            title: t('nav-clinic-settings'),
            testId: 'nav-clinic-settings',
            to: routes.settings.clinic.$path(),
          },
          {
            title: t('nav-genders'),
            testId: 'nav-genders',
            to: routes.settings.genders.$path(),
          },
        ],
      },
      {
        title: t('nav-permissions'),
        testId: 'nav-permissions',
        to: routes.permissions.$path(),
        Icon: <ShieldOutlined />,
      },
    ];
    return [
      {
        title: t('nav-main'),
        navigations: filterByPermission(main, checkIsPermitted),
      },
      {
        title: t('nav-system'),
        navigations: filterByPermission(system, checkIsPermitted),
      },
    ].filter((group) => {
      return group.navigations.length > 0;
    });
  }, [t, checkIsPermitted]);

  return (
    <nav aria-label={t('nav-label')} className={styles.nav}>
      <NavigationHeader isCollapsed={isCollapsed} />
      <div className={styles.sections}>
        {groups.map((group) => (
          <NavigationGroup
            key={group.title}
            {...group}
            isCollapsed={isCollapsed}
            onNavigate={onNavigate}
          />
        ))}
      </div>
    </nav>
  );
}
