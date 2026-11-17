import {
  BadgeOutlined,
  CalendarTodayOutlined,
  DashboardOutlined,
  PersonalInjuryOutlined,
  SettingsOutlined,
  ShieldOutlined,
} from '@mui/icons-material';
import type { Permission } from '@practio/permissions';
import { permissionForPath, routes } from '@/shared/router';

export type NavItem = {
  labelKey: string;
  to: string;
  Icon: typeof DashboardOutlined;
};

export type NavSection = {
  labelKey: string;
  items: NavItem[];
};

export const navSections: NavSection[] = [
  {
    labelKey: 'nav-main',
    items: [
      {
        labelKey: 'nav-dashboard',
        to: routes.$path(),
        Icon: DashboardOutlined,
      },
      {
        labelKey: 'nav-patients',
        to: routes.patients.$path(),
        Icon: PersonalInjuryOutlined,
      },
      {
        labelKey: 'nav-calendar',
        to: routes.calendar.$path(),
        Icon: CalendarTodayOutlined,
      },
      {
        labelKey: 'nav-employees',
        to: routes.employees.$path(),
        Icon: BadgeOutlined,
      },
    ],
  },
  {
    labelKey: 'nav-system',
    items: [
      {
        labelKey: 'nav-settings',
        to: routes.settings.$path(),
        Icon: SettingsOutlined,
      },
      {
        labelKey: 'nav-permissions',
        to: routes.permissions.$path(),
        Icon: ShieldOutlined,
      },
    ],
  },
];

// Drops items the role may not open, then sections left empty.
export function visibleNavSections(
  sections: NavSection[],
  can: (permission: Permission) => boolean,
): NavSection[] {
  return sections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => {
        // The routes are guarded by the same map, so a visible item always opens.
        const permission = permissionForPath(item.to);
        return !permission || can(permission);
      }),
    }))
    .filter((section) => section.items.length > 0);
}
