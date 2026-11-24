import { useTable } from '@tanstack/react-table';
import { useServerSorting } from '@/shared/hooks/list-state';
import { PATIENT_SORT_FIELDS } from '../utils/patients-list-params';
import { patientsTableFeatures } from '../constants/patients-table-features';
import type { Patient } from '@/entities/patient';
import {
  PATIENT_ACTIONS_COLUMN,
  usePatientsColumns,
} from './use-patients-columns';

export function usePatientsTable(patients: Patient[]) {
  const columns = usePatientsColumns();
  const { sorting, onSortingChange } = useServerSorting(PATIENT_SORT_FIELDS);

  return useTable({
    features: patientsTableFeatures,
    columns,
    data: patients,
    getRowId: (patient) => patient.id,
    // Rows arrive sorted from the API; never re-sort them here.
    manualSorting: true,
    state: { sorting },
    onSortingChange,
    initialState: {
      columnPinning: { start: [], end: [PATIENT_ACTIONS_COLUMN] },
    },
  });
}
