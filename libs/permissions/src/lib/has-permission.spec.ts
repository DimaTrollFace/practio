import {
  hasAllPermissions,
  hasPermission,
  permissionsOf,
} from './has-permission.js';
import { Permission, PERMISSIONS } from './permission.js';
import { isRole, Role, ROLES } from './role.js';

describe('permissionsOf', () => {
  it('gives the admin every permission', () => {
    expect(permissionsOf(Role.Admin)).toEqual(PERMISSIONS);
  });

  it('defines permissions for every role', () => {
    for (const role of ROLES) {
      expect(permissionsOf(role).length).toBeGreaterThan(0);
    }
  });
});

describe('hasPermission', () => {
  it.each([
    [Role.Doctor, Permission.MedicalRecordsWrite, true],
    [Role.Nurse, Permission.MedicalRecordsRead, true],
    [Role.Nurse, Permission.MedicalRecordsWrite, false],
    [Role.Receptionist, Permission.MedicalRecordsRead, false],
    [Role.Receptionist, Permission.CalendarWrite, true],
    [Role.Doctor, Permission.SettingsManage, false],
    [Role.Doctor, Permission.EmployeesWrite, false],
    [Role.Admin, Permission.PermissionsRead, true],
  ])('%s has %s: %s', (role, permission, expected) => {
    expect(hasPermission(role, permission)).toBe(expected);
  });

  // Creating, editing and deleting employees is the admin's alone.
  it('lets only the admin write employees', () => {
    expect(
      ROLES.filter((role) => hasPermission(role, Permission.EmployeesWrite)),
    ).toEqual([Role.Admin]);
  });

  it('denies an unknown role', () => {
    expect(hasPermission('ghost' as Role, Permission.PatientsRead)).toBe(false);
  });
});

describe('hasAllPermissions', () => {
  it('requires every permission', () => {
    expect(
      hasAllPermissions(Role.Nurse, [
        Permission.PatientsRead,
        Permission.MedicalRecordsRead,
      ]),
    ).toBe(true);
    expect(
      hasAllPermissions(Role.Nurse, [
        Permission.PatientsRead,
        Permission.MedicalRecordsWrite,
      ]),
    ).toBe(false);
  });

  it('allows an empty list', () => {
    expect(hasAllPermissions(Role.Receptionist, [])).toBe(true);
  });
});

describe('isRole', () => {
  it('accepts known roles only', () => {
    expect(isRole('doctor')).toBe(true);
    expect(isRole('superuser')).toBe(false);
    expect(isRole(undefined)).toBe(false);
  });
});
