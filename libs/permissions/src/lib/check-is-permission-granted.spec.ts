import {
  checkIsEveryPermissionGranted,
  checkIsPermissionGranted,
  permissionsOf,
} from './check-is-permission-granted.js';
import { Permission } from './permission.js';
import { isRole, Role, ROLES } from './role.js';

describe('permissionsOf', () => {
  it('gives an unknown role nothing', () => {
    expect(permissionsOf('ghost' as Role)).toEqual([]);
  });
});

describe('checkIsPermissionGranted', () => {
  it.each([
    [Role.Doctor, Permission.MedicalRecordsWrite, true],
    [Role.Nurse, Permission.MedicalRecordsRead, true],
    [Role.Nurse, Permission.MedicalRecordsWrite, false],
    [Role.Receptionist, Permission.MedicalRecordsRead, false],
    [Role.Receptionist, Permission.CalendarWrite, true],
    [Role.Doctor, Permission.SettingsManage, false],
    [Role.Doctor, Permission.EmployeesWrite, false],
    [Role.Admin, Permission.PermissionsRead, true],
    [Role.Admin, Permission.PermissionsWrite, true],
    [Role.Doctor, Permission.PermissionsWrite, false],
  ])('%s has %s: %s', (role, permission, isExpected) => {
    expect(checkIsPermissionGranted(role, permission)).toBe(isExpected);
  });

  // Creating, editing and deleting employees is the admin's alone.
  it('lets only the admin write employees', () => {
    expect(
      ROLES.filter((role) =>
        checkIsPermissionGranted(role, Permission.EmployeesWrite),
      ),
    ).toEqual([Role.Admin]);
  });

  it('denies an unknown role', () => {
    expect(
      checkIsPermissionGranted('ghost' as Role, Permission.PatientsRead),
    ).toBe(false);
  });
});

describe('checkIsEveryPermissionGranted', () => {
  it('requires every permission', () => {
    expect(
      checkIsEveryPermissionGranted(Role.Nurse, [
        Permission.PatientsRead,
        Permission.MedicalRecordsRead,
      ]),
    ).toBe(true);
    expect(
      checkIsEveryPermissionGranted(Role.Nurse, [
        Permission.PatientsRead,
        Permission.MedicalRecordsWrite,
      ]),
    ).toBe(false);
  });

  it('allows an empty list', () => {
    expect(checkIsEveryPermissionGranted(Role.Receptionist, [])).toBe(true);
  });
});

describe('isRole', () => {
  it('accepts known roles only', () => {
    expect(isRole('doctor')).toBe(true);
    expect(isRole('superuser')).toBe(false);
    expect(isRole(undefined)).toBe(false);
  });
});
