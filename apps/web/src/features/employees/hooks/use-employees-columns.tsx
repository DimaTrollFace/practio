import { Typography } from '@mui/material';
import { createColumnHelper } from '@tanstack/react-table';
import { useMemo } from 'react';
import { useTranslate } from '@/shared/i18n';
import { EmployeeActions } from '../components/employee-actions';
import { employeesTableFeatures } from '../model/employees-table-features';
import type { Employee } from '../types/employee';

export const EMPLOYEE_ACTIONS_COLUMN = 'actions';

const helper = createColumnHelper<typeof employeesTableFeatures, Employee>();

// Supporting details are muted, as in the design; the name stands out.
const renderSecondary = (value: string) => (
  <Typography component="span" variant="inherit" color="text.secondary">
    {value}
  </Typography>
);

// Rebuilt only when the language changes, so the table keeps stable columns.
// Sortable column ids match EMPLOYEE_SORT_FIELDS, which the API sorts by.
export function useEmployeesColumns() {
  const { t } = useTranslate();

  return useMemo(
    () =>
      helper.columns([
        helper.accessor('name', {
          header: t('employees-column-name'),
          cell: (info) => (
            <Typography component="span" variant="subtitle1" noWrap>
              {info.getValue()}
            </Typography>
          ),
        }),
        helper.accessor('email', {
          header: t('employees-column-email'),
          cell: (info) => renderSecondary(info.getValue()),
        }),
        // Not in EMPLOYEE_SORT_FIELDS: the API does not sort by role.
        helper.accessor('role', {
          header: t('employees-column-role'),
          enableSorting: false,
          cell: (info) => renderSecondary(t(`role-${info.getValue()}`)),
        }),
        helper.accessor('createdAt', {
          header: t('employees-column-joined'),
          cell: (info) =>
            renderSecondary(
              t('employees-joined-date', {
                date: new Date(info.getValue()),
                formatParams: { date: { dateStyle: 'medium' } },
              }),
            ),
        }),
        // Pinned to the end in use-employees-table, so actions stay in view.
        helper.display({
          id: EMPLOYEE_ACTIONS_COLUMN,
          header: t('employees-column-actions'),
          size: 88,
          cell: (info) => <EmployeeActions employee={info.row.original} />,
        }),
      ]),
    [t],
  );
}
