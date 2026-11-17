// Format: `<resource>:<action>`.
export enum Permission {
  PatientsRead = 'patients:read',
  PatientsWrite = 'patients:write',
  MedicalRecordsRead = 'medical-records:read',
  MedicalRecordsWrite = 'medical-records:write',
  CalendarRead = 'calendar:read',
  CalendarWrite = 'calendar:write',
  EmployeesRead = 'employees:read',
  EmployeesWrite = 'employees:write',
  SettingsManage = 'settings:manage',
  PermissionsRead = 'permissions:read',
}

export const PERMISSIONS: readonly Permission[] = Object.values(Permission);
