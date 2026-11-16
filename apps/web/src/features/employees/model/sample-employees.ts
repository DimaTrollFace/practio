import type {
  Employee,
  EmployeeDepartment,
  EmployeeRole,
  EmployeeStatus,
} from '../types/employee';

// Placeholder rows until the employees API exists.
const featuredEmployees: Employee[] = [
  {
    id: '1',
    staffId: 'EMP-0821',
    name: 'Olivia Bennett',
    email: 'olivia.bennett@practio.dev',
    department: 'cardiology',
    title: 'Head of Department',
    role: 'doctor',
    phone: '+1 202 555 0141',
    status: 'active',
    location: 'Building A - Rm 302',
    joinedAt: '2019-10-12',
  },
  {
    id: '2',
    staffId: 'EMP-1104',
    name: 'Liam Carter',
    email: 'liam.carter@practio.dev',
    department: 'emergency',
    title: 'Lead Triage Nurse',
    role: 'nurse',
    phone: '+1 202 555 0178',
    status: 'active',
    location: 'Emergency Wing',
    joinedAt: '2021-03-04',
  },
  {
    id: '3',
    staffId: 'EMP-0943',
    name: 'Sophia Nguyen',
    email: 'sophia.nguyen@practio.dev',
    department: 'administration',
    title: 'Front Desk Coordinator',
    role: 'receptionist',
    phone: '+1 202 555 0112',
    status: 'inactive',
    location: 'Main Lobby',
    joinedAt: '2020-07-19',
  },
  {
    id: '4',
    staffId: 'EMP-1450',
    name: 'Noah Patel',
    email: 'noah.patel@practio.dev',
    department: 'administration',
    title: 'Operations Director',
    role: 'admin',
    phone: '+1 202 555 0195',
    status: 'active',
    location: 'Exec Suite 4',
    joinedAt: '2018-11-01',
  },
  {
    id: '5',
    staffId: 'EMP-1289',
    name: 'Emma Rossi',
    email: 'emma.rossi@practio.dev',
    department: 'neurology',
    title: 'Clinical Neurologist',
    role: 'doctor',
    phone: '+1 202 555 0123',
    status: 'active',
    location: 'Neuro Center Rm 12',
    joinedAt: '2022-02-15',
  },
  {
    id: '6',
    staffId: 'EMP-1502',
    name: 'James Okafor',
    email: 'james.okafor@practio.dev',
    department: 'radiology',
    title: 'MRI Technologist',
    role: 'nurse',
    phone: '+1 202 555 0167',
    status: 'inactive',
    location: 'Diagnostic Imaging 1',
    joinedAt: '2023-06-28',
  },
  {
    id: '7',
    staffId: 'EMP-1620',
    name: 'Ava Kowalski',
    email: 'ava.kowalski@practio.dev',
    department: 'pediatrics',
    title: 'Attending Pediatrician',
    role: 'doctor',
    phone: '+1 202 555 0189',
    status: 'active',
    location: "Children's Clinic B",
    joinedAt: '2021-09-10',
  },
  {
    id: '8',
    staffId: 'EMP-1335',
    name: 'Lucas Fischer',
    email: 'lucas.fischer@practio.dev',
    department: 'general-practice',
    title: 'Patient Services Lead',
    role: 'receptionist',
    phone: '+1 202 555 0134',
    status: 'active',
    location: 'Clinic C',
    joinedAt: '2024-08-05',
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
const departments: EmployeeDepartment[] = [
  'cardiology',
  'emergency',
  'pediatrics',
  'neurology',
  'radiology',
  'general-practice',
  'laboratory',
  'administration',
];
const titles: Record<EmployeeRole, string> = {
  doctor: 'Attending Physician',
  nurse: 'Registered Nurse',
  receptionist: 'Front Desk Coordinator',
  admin: 'Clinic Administrator',
};
const locations = [
  'Building A - Rm 302',
  'Emergency Wing',
  "Children's Clinic B",
  'Neuro Center Rm 12',
  'Diagnostic Imaging 1',
  'Central Lab Core',
];

// 50 deterministic rows (10 first × 5 last names) to see how a longer table feels.
const generatedEmployees: Employee[] = lastNames.flatMap((last, l) =>
  firstNames.map((first, f) => {
    const n = l * firstNames.length + f;
    const status: EmployeeStatus = n % 7 === 0 ? 'inactive' : 'active';
    const role = roles[n % roles.length];
    const month = String((n % 12) + 1).padStart(2, '0');
    const day = String((n % 28) + 1).padStart(2, '0');

    return {
      id: String(featuredEmployees.length + n + 1),
      staffId: `EMP-${String(2000 + n).padStart(4, '0')}`,
      name: `${first} ${last}`,
      email: `${first}.${last}@practio.dev`.toLowerCase(),
      role,
      department: departments[n % departments.length],
      title: titles[role],
      phone: `+1 202 555 ${String(200 + n).padStart(4, '0')}`,
      status,
      location: locations[n % locations.length],
      joinedAt: `${2018 + (n % 7)}-${month}-${day}`,
    };
  }),
);

export const sampleEmployees: Employee[] = [
  ...featuredEmployees,
  ...generatedEmployees,
];
