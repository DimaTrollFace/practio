import { screen } from '@testing-library/react';
import { Permission, Role } from '@practio/permissions';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { PermissionsMatrix } from './permissions-matrix';

function cell(role: Role, permission: Permission) {
  return screen.getByTestId(`permission-${role}-${permission}`);
}

describe('PermissionsMatrix', () => {
  it('marks what each role is granted', () => {
    renderWithProviders(<PermissionsMatrix />);

    expect(cell(Role.Admin, Permission.SettingsManage).dataset.granted).toBe(
      'true',
    );
    expect(cell(Role.Nurse, Permission.PatientsWrite).dataset.granted).toBe(
      'true',
    );
    expect(cell(Role.Nurse, Permission.EmployeesWrite).dataset.granted).toBe(
      'false',
    );
    expect(
      cell(Role.Receptionist, Permission.PermissionsRead).dataset.granted,
    ).toBe('false');
  });
});
