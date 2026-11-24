import type { Employee } from '@/entities/employee';
import { EmployeeCard } from './employee-card';
import styles from './employees-mobile-view.module.scss';

interface Props {
  /** One page of employees, already sorted and paged by the server. */
  employees: Employee[];
}

// Card layout for small screens, where a table would scroll sideways.
export function EmployeesMobileView({ employees }: Props) {
  return (
    <ul className={styles.root}>
      {employees.map((employee) => (
        <li key={employee.id} className={styles.item}>
          <EmployeeCard employee={employee} />
        </li>
      ))}
    </ul>
  );
}
