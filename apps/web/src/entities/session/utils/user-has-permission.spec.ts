import { Permission } from '@practio/permissions';
import { describe, expect, it } from 'vitest';
import { userHasPermission } from './user-has-permission';

describe('userHasPermission', () => {
  it('grants what the role allows', () => {
    expect(
      userHasPermission({ role: 'doctor' }, Permission.MedicalRecordsWrite),
    ).toBe(true);
  });

  it('denies what the role does not allow', () => {
    expect(
      userHasPermission({ role: 'receptionist' }, Permission.SettingsManage),
    ).toBe(false);
  });

  it('denies a missing user', () => {
    expect(userHasPermission(null, Permission.PatientsRead)).toBe(false);
    expect(userHasPermission(undefined, Permission.PatientsRead)).toBe(false);
  });

  it('denies an unknown role', () => {
    expect(
      userHasPermission({ role: 'ghost' as 'admin' }, Permission.PatientsRead),
    ).toBe(false);
  });
});
