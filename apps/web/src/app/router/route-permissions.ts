import { Permission } from '@practio/permissions';
import { matchPath } from 'react-router';
import { routes } from '@/shared/config/routes';

// The only place that says which permission opens which page.
// The route guard and the navigation both read it.
// Not listed: any signed-in user may open the page.
const ROUTE_PERMISSIONS: ReadonlyArray<readonly [string, Permission]> = [
  // Before /patients: the first match wins, and creating needs more than reading.
  [routes.patients.new.$path(), Permission.PatientsWrite],
  [routes.patients.$path(), Permission.PatientsRead],
  [routes.calendar.$path(), Permission.CalendarRead],
  // Before /employees: the first match wins, and creating needs more than reading.
  [routes.employees.new.$path(), Permission.EmployeesWrite],
  [routes.employees.$path(), Permission.EmployeesRead],
  [routes.settings.$path(), Permission.SettingsManage],
  [routes.permissions.$path(), Permission.PermissionsRead],
];

// end: false, so nested pages (/patients/:id) inherit their section's permission.
export function permissionForPath(pathname: string): Permission | undefined {
  return ROUTE_PERMISSIONS.find(([path]) =>
    matchPath({ path, end: false }, pathname),
  )?.[1];
}
