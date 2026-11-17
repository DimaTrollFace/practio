import { Permission, PERMISSIONS } from './permission.js';
import { Role } from './role.js';

// The single source of truth for what each role may do.
export const ROLE_PERMISSIONS: Readonly<Record<Role, readonly Permission[]>> = {
  [Role.Admin]: PERMISSIONS,
  [Role.Doctor]: [
    Permission.PatientsRead,
    Permission.PatientsWrite,
    Permission.MedicalRecordsRead,
    Permission.MedicalRecordsWrite,
    Permission.CalendarRead,
    Permission.CalendarWrite,
    Permission.EmployeesRead,
  ],
  [Role.Nurse]: [
    Permission.PatientsRead,
    Permission.PatientsWrite,
    Permission.MedicalRecordsRead,
    Permission.CalendarRead,
    Permission.CalendarWrite,
    Permission.EmployeesRead,
  ],
  [Role.Receptionist]: [
    Permission.PatientsRead,
    Permission.PatientsWrite,
    Permission.CalendarRead,
    Permission.CalendarWrite,
    Permission.EmployeesRead,
  ],
};
