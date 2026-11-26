import { Role } from '@practio/permissions';

export const DEMO_PASSWORD = 'practio';

export interface DemoUser {
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
}

// One account per role, all sharing DEMO_PASSWORD.
export const DEMO_USERS: DemoUser[] = [
  {
    email: 'demo@practio.dev',
    firstName: 'Demo',
    lastName: 'Admin',
    role: Role.Admin,
  },
  {
    email: 'doctor@practio.dev',
    firstName: 'Demo',
    lastName: 'Doctor',
    role: Role.Doctor,
  },
  {
    email: 'nurse@practio.dev',
    firstName: 'Demo',
    lastName: 'Nurse',
    role: Role.Nurse,
  },
  {
    email: 'reception@practio.dev',
    firstName: 'Demo',
    lastName: 'Receptionist',
    role: Role.Receptionist,
  },
];
