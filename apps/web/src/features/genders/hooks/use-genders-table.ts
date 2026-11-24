import { useTable } from '@tanstack/react-table';
import { gendersTableFeatures } from '../constants/genders-table-features';
import type { Gender } from '@/entities/gender';
import {
  GENDER_ACTIONS_COLUMN,
  useGendersColumns,
} from './use-genders-columns';

// `genders` must keep its identity between renders (the query result does),
// or the row model is rebuilt every render.
export function useGendersTable(genders: Gender[]) {
  const columns = useGendersColumns();

  return useTable({
    features: gendersTableFeatures,
    columns,
    data: genders,
    getRowId: (gender) => gender.id,
    initialState: {
      columnPinning: { start: [], end: [GENDER_ACTIONS_COLUMN] },
    },
  });
}
