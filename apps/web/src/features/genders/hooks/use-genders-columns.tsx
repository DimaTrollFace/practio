import { createColumnHelper } from '@tanstack/react-table';
import { useMemo } from 'react';
import { useTranslate } from '@/shared/i18n';
import { GenderActions } from '../components/gender-actions';
import { gendersTableFeatures } from '../constants/genders-table-features';
import type { Gender } from '@/entities/gender';

export const GENDER_ACTIONS_COLUMN = 'actions';

const helper = createColumnHelper<typeof gendersTableFeatures, Gender>();

// Rebuilt only when the language changes, so the table keeps stable columns.
export function useGendersColumns() {
  const { t } = useTranslate();

  return useMemo(
    () =>
      helper.columns([
        helper.accessor('title', {
          header: t('genders-column-title'),
          enableSorting: false,
        }),
        // Pinned to the end in use-genders-table, so actions stay in view.
        helper.display({
          id: GENDER_ACTIONS_COLUMN,
          header: t('genders-column-actions'),
          size: 88,
          cell: (info) => <GenderActions gender={info.row.original} />,
        }),
      ]),
    [t],
  );
}
