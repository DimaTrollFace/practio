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

/** A page link inside a nav group. */
export type NavLink = {
  labelKey: string;
  to: string;
};

export type NavItem = NavLink & {
  Icon: typeof DashboardOutlined;
  /**
   * Makes the item an expandable group. `to` is then the group's own path:
   * the collapsed rail links to it, and it opens the first child page.
   */
  children?: NavLink[];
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
        children: [
          {
            labelKey: 'nav-clinic-settings',
            to: routes.settings.clinic.$path(),
          },
        ],
      },
      {
        labelKey: 'nav-permissions',
        to: routes.permissions.$path(),
        Icon: ShieldOutlined,
      },
    ],
  },
];

// Drops items and group pages the role may not open, then groups and
// sections left empty.
export function visibleNavSections(
  sections: NavSection[],
  can: (permission: Permission) => boolean,
): NavSection[] {
  // The routes are guarded by the same map, so a visible link always opens.
  const isVisible = (link: NavLink) => {
    const permission = permissionForPath(link.to);
    return !permission || can(permission);
  };

  return sections
    .map((section) => ({
      ...section,
      items: section.items
        .filter(isVisible)
        .map((item) =>
          item.children
            ? { ...item, children: item.children.filter(isVisible) }
            : item,
        )
        // A group with no page left to open is dropped.
        .filter((item) => !item.children || item.children.length > 0),
    }))
    .filter((section) => section.items.length > 0);
}
