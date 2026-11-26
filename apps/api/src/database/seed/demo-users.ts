import { Role } from '@practio/permissions';

export const DEMO_PASSWORD = 'practio';

export interface DemoUser {
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
}

// The employees who work shifts and take appointments.
export const DEMO_EMPLOYEE_EMAILS = {
  doctor: 'doctor@practio.dev',
  secondDoctor: 'sarah.mitchell@practio.dev',
  nurse: 'nurse@practio.dev',
  secondNurse: 'grace.turner@practio.dev',
} as const;

// One account per role, plus a second doctor and nurse for a fuller calendar.
// All share DEMO_PASSWORD.
export const DEMO_USERS: DemoUser[] = [
  {
    email: 'demo@practio.dev',
    firstName: 'Demo',
    lastName: 'Admin',
    role: Role.Admin,
  },
  {
    email: DEMO_EMPLOYEE_EMAILS.doctor,
    firstName: 'Demo',
    lastName: 'Doctor',
    role: Role.Doctor,
  },
  {
    email: DEMO_EMPLOYEE_EMAILS.secondDoctor,
    firstName: 'Sarah',
    lastName: 'Mitchell',
    role: Role.Doctor,
  },
  {
    email: DEMO_EMPLOYEE_EMAILS.nurse,
    firstName: 'Demo',
    lastName: 'Nurse',
    role: Role.Nurse,
  },
  {
    email: DEMO_EMPLOYEE_EMAILS.secondNurse,
    firstName: 'Grace',
    lastName: 'Turner',
    role: Role.Nurse,
  },
  {
    email: 'reception@practio.dev',
    firstName: 'Demo',
    lastName: 'Receptionist',
    role: Role.Receptionist,
  },
];
