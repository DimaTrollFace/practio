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
    expect(
      cell(Role.Nurse, Permission.MedicalRecordsRead).dataset.granted,
    ).toBe('true');
    expect(
      cell(Role.Nurse, Permission.MedicalRecordsWrite).dataset.granted,
    ).toBe('false');
    expect(
      cell(Role.Receptionist, Permission.MedicalRecordsRead).dataset.granted,
    ).toBe('false');
  });

  it('has one row per permission and one column per role', () => {
    renderWithProviders(<PermissionsMatrix />);

    const matrix = screen.getByTestId('permissions-matrix');
    // Header row plus one row per permission.
    expect(matrix.querySelectorAll('tr')).toHaveLength(
      Object.values(Permission).length + 1,
    );
    expect(matrix.querySelectorAll('thead th')).toHaveLength(
      Object.values(Role).length + 1,
    );
  });
});
