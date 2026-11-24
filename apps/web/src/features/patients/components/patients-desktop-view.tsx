import { DataTable } from '@/shared/components/table';
import { usePatientsTable } from '../hooks/use-patients-table';
import type { Patient } from '@/entities/patient';

interface Props {
  /** One page of patients, already sorted and paged by the server. */
  patients: Patient[];
}

// Table layout for wide screens.
export function PatientsDesktopView({ patients }: Props) {
  const table = usePatientsTable(patients);

  return <DataTable table={table} />;
}
