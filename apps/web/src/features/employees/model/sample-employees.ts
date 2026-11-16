import type { Employee, EmployeeRole, EmployeeStatus } from '../types/employee';

// Placeholder rows until the employees API exists.
const featuredEmployees: Employee[] = [
  {
    id: '1',
    name: 'Olivia Bennett',
    email: 'olivia.bennett@practio.dev',
    role: 'doctor',
    phone: '+1 202 555 0141',
    status: 'active',
  },
  {
    id: '2',
    name: 'Liam Carter',
    email: 'liam.carter@practio.dev',
    role: 'nurse',
    phone: '+1 202 555 0178',
    status: 'active',
  },
  {
    id: '3',
    name: 'Sophia Nguyen',
    email: 'sophia.nguyen@practio.dev',
    role: 'receptionist',
    phone: '+1 202 555 0112',
    status: 'inactive',
  },
  {
    id: '4',
    name: 'Noah Patel',
    email: 'noah.patel@practio.dev',
    role: 'admin',
    phone: '+1 202 555 0195',
    status: 'active',
  },
  {
    id: '5',
    name: 'Emma Rossi',
    email: 'emma.rossi@practio.dev',
    role: 'doctor',
    phone: '+1 202 555 0123',
    status: 'active',
  },
  {
    id: '6',
    name: 'James Okafor',
    email: 'james.okafor@practio.dev',
    role: 'nurse',
    phone: '+1 202 555 0167',
    status: 'inactive',
  },
  {
    id: '7',
    name: 'Ava Kowalski',
    email: 'ava.kowalski@practio.dev',
    role: 'doctor',
    phone: '+1 202 555 0189',
    status: 'active',
  },
  {
    id: '8',
    name: 'Lucas Fischer',
    email: 'lucas.fischer@practio.dev',
    role: 'receptionist',
    phone: '+1 202 555 0134',
    status: 'active',
  },
];

const firstNames = [
  'Mia',
  'Ethan',
  'Isla',
  'Mateo',
  'Chloe',
  'Leo',
  'Zoe',
  'Hugo',
  'Nora',
  'Owen',
];
const lastNames = ['Silva', 'Murphy', 'Haddad', 'Lindqvist', 'Moreau'];
const roles: EmployeeRole[] = ['doctor', 'nurse', 'receptionist', 'admin'];

// 50 deterministic rows (10 first × 5 last names) to see how a longer table feels.
const generatedEmployees: Employee[] = lastNames.flatMap((last, l) =>
  firstNames.map((first, f) => {
    const n = l * firstNames.length + f;
    const status: EmployeeStatus = n % 7 === 0 ? 'inactive' : 'active';

    return {
      id: String(featuredEmployees.length + n + 1),
      name: `${first} ${last}`,
      email: `${first}.${last}@practio.dev`.toLowerCase(),
      role: roles[n % roles.length],
      phone: `+1 202 555 ${String(200 + n).padStart(4, '0')}`,
      status,
    };
  }),
);

export const sampleEmployees: Employee[] = [
  ...featuredEmployees,
  // ...generatedEmployees,
];
