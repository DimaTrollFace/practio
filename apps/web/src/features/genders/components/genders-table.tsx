import { DataTable } from '@/shared/components/table';
import { useGendersTable } from '../hooks/use-genders-table';
import type { Gender } from '@/entities/gender';

export interface GendersTableProps {
  /** Every gender, already sorted by the API. */
  genders: Gender[];
}

// One title column and the actions fit any width, so phones get the table too.
export function GendersTable({ genders }: GendersTableProps) {
  const table = useGendersTable(genders);

  return <DataTable table={table} />;
}
