import { Permission } from '@practio/permissions';
import { describe, expect, it } from 'vitest';
import { permissionForPath } from './route-permissions';

describe('permissionForPath', () => {
  it.each([
    ['/patients', Permission.PatientsRead],
    ['/patients/new', Permission.PatientsWrite],
    ['/patients/42/general', Permission.PatientsRead],
    ['/calendar', Permission.CalendarRead],
    ['/employees', Permission.EmployeesRead],
    ['/employees/new', Permission.EmployeesWrite],
    ['/employees/42/general', Permission.EmployeesRead],
    ['/employees/42/schedules', Permission.EmployeesRead],
    ['/settings', Permission.SettingsManage],
    ['/settings/clinic/general', Permission.SettingsManage],
    ['/settings/genders', Permission.SettingsManage],
    ['/permissions', Permission.PermissionsRead],
  ])('requires a permission for %s', (pathname, permission) => {
    expect(permissionForPath(pathname)).toBe(permission);
  });

  it('applies a section permission to its nested pages', () => {
    expect(permissionForPath('/patients/123')).toBe(Permission.PatientsRead);
  });

  it.each(['/', '/profile', '/patientsx'])(
    'requires nothing for %s',
    (pathname) => {
      expect(permissionForPath(pathname)).toBeUndefined();
    },
  );
});
