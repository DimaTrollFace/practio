import type { Patient } from '@/entities/patient';
import { PatientCard } from './patient-card';
import styles from './patients-mobile-view.module.scss';

interface Props {
  /** One page of patients, already sorted and paged by the server. */
  patients: Patient[];
}

// Card layout for small screens, where a table would scroll sideways.
export function PatientsMobileView({ patients }: Props) {
  return (
    <ul className={styles.root}>
      {patients.map((patient) => (
        <li key={patient.id} className={styles.item}>
          <PatientCard patient={patient} />
        </li>
      ))}
    </ul>
  );
}
