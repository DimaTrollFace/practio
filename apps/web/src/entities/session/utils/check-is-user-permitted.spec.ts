import { Permission } from '@practio/permissions';
import { describe, expect, it } from 'vitest';
import { checkIsUserPermitted } from './check-is-user-permitted';

describe('checkIsUserPermitted', () => {
  it('grants what the role allows', () => {
    expect(
      checkIsUserPermitted({ role: 'doctor' }, Permission.MedicalRecordsWrite),
    ).toBe(true);
  });

  it('denies what the role does not allow', () => {
    expect(
      checkIsUserPermitted({ role: 'receptionist' }, Permission.SettingsManage),
    ).toBe(false);
  });

  it('denies a missing user', () => {
    expect(checkIsUserPermitted(null, Permission.PatientsRead)).toBe(false);
    expect(checkIsUserPermitted(undefined, Permission.PatientsRead)).toBe(
      false,
    );
  });

  it('denies an unknown role', () => {
    expect(
      checkIsUserPermitted(
        { role: 'ghost' as 'admin' },
        Permission.PatientsRead,
      ),
    ).toBe(false);
  });
});
