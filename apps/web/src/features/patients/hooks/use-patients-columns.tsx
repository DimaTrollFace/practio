import { Typography } from '@mui/material';
import { createColumnHelper } from '@tanstack/react-table';
import { useMemo } from 'react';
import { useSourceGenders } from '@/features/genders';
import { useTranslate } from '@/shared/i18n';
import {
  TemplateDate,
  TemplateEmail,
  TemplateUser,
} from '@/shared/components/templates';
import { PatientActions } from '../components/patient-actions';
import { TemplateBirthDate } from '../components/template-birth-date';
import { patientsTableFeatures } from '../model/patients-table-features';
import type { Patient } from '../types/patient';

export const PATIENT_ACTIONS_COLUMN = 'actions';

const helper = createColumnHelper<typeof patientsTableFeatures, Patient>();

// Supporting details are muted; the name stands out. Unknown ones show a dash.
const renderSecondary = (value: string | null) => (
  <Typography component="span" variant="inherit" color="text.secondary">
    {value || '—'}
  </Typography>
);

// Rebuilt only when the language or the genders change, so the table keeps
// stable columns. Sortable column ids match PATIENT_SORT_FIELDS.
export function usePatientsColumns() {
  const { t } = useTranslate();
  const { map: genders } = useSourceGenders();

  return useMemo(
    () =>
      helper.columns([
        helper.accessor('name', {
          header: t('patients-column-name'),
          cell: (info) => <TemplateUser name={info.getValue()} />,
        }),
        helper.accessor('dateOfBirth', {
          header: t('patients-column-date-of-birth'),
          cell: (info) => <TemplateBirthDate value={info.getValue()} />,
        }),
        // The columns below are not in PATIENT_SORT_FIELDS: the API does not sort by them.
        helper.accessor('genderId', {
          header: t('patients-column-gender'),
          enableSorting: false,
          cell: (info) => {
            const genderId = info.getValue();
            return renderSecondary(
              genderId ? (genders[genderId]?.title ?? null) : null,
            );
          },
        }),
        helper.accessor('phone', {
          header: t('patients-column-phone'),
          enableSorting: false,
          cell: (info) => renderSecondary(info.getValue()),
        }),
        helper.accessor('email', {
          header: t('patients-column-email'),
          enableSorting: false,
          cell: (info) => {
            const value = info.getValue();
            return value ? (
              <TemplateEmail value={value} />
            ) : (
              renderSecondary(null)
            );
          },
        }),
        helper.accessor('createdAt', {
          header: t('patients-column-created'),
          cell: (info) => <TemplateDate value={info.getValue()} />,
        }),
        // Pinned to the end in use-patients-table, so actions stay in view.
        helper.display({
          id: PATIENT_ACTIONS_COLUMN,
          header: t('patients-column-actions'),
          size: 88,
          cell: (info) => <PatientActions patient={info.row.original} />,
        }),
      ]),
    [t, genders],
  );
}
