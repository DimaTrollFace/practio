import {
  BadgeOutlined,
  CalendarTodayOutlined,
  DashboardOutlined,
  PersonalInjuryOutlined,
  SettingsOutlined,
  ShieldOutlined,
} from '@mui/icons-material';
import { Permission } from '@practio/permissions';
import { routes } from '@/shared/router';

export type NavItem = {
  labelKey: string;
  to: string;
  Icon: typeof DashboardOutlined;
  // Omitted: every signed-in user sees the item.
  permission?: Permission;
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
        permission: Permission.PatientsRead,
        Icon: PersonalInjuryOutlined,
      },
      {
        labelKey: 'nav-calendar',
        to: routes.calendar.$path(),
        permission: Permission.CalendarRead,
        Icon: CalendarTodayOutlined,
      },
      {
        labelKey: 'nav-employees',
        to: routes.employees.$path(),
        permission: Permission.EmployeesRead,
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
        permission: Permission.SettingsManage,
        Icon: SettingsOutlined,
      },
      {
        labelKey: 'nav-permissions',
        to: routes.permissions.$path(),
        permission: Permission.PermissionsRead,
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
      items: section.items.filter(
        (item) => !item.permission || can(item.permission),
      ),
    }))
    .filter((section) => section.items.length > 0);
}
