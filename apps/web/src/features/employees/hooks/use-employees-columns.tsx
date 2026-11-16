import { Typography } from '@mui/material';
import { createColumnHelper } from '@tanstack/react-table';
import { useMemo } from 'react';
import { useTranslate } from '@/shared/i18n';
import { EmployeeActions } from '../components/employee-actions';
import { EmployeeStatus } from '../components/employee-status';
import { employeesTableFeatures } from '../model/employees-table-features';
import type { Employee } from '../types/employee';

export const EMPLOYEE_ACTIONS_COLUMN = 'actions';

const helper = createColumnHelper<typeof employeesTableFeatures, Employee>();

// Supporting details are muted, as in the design; the name stands out.
const secondary = (value: string) => (
  <Typography component="span" variant="inherit" color="text.secondary">
    {value}
  </Typography>
);

// Rebuilt only when the language changes, so the table keeps stable columns.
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
        helper.accessor('staffId', {
          header: t('employees-column-staff-id'),
          cell: (info) => secondary(info.getValue()),
        }),
        helper.accessor('email', {
          header: t('employees-column-email'),
          cell: (info) => secondary(info.getValue()),
        }),
        helper.accessor('role', {
          header: t('employees-column-role'),
          cell: (info) => t(`employees-role-${info.getValue()}`),
        }),
        helper.accessor('department', {
          header: t('employees-column-department'),
          cell: (info) => t(`employees-department-${info.getValue()}`),
        }),
        helper.accessor('title', {
          header: t('employees-column-title'),
          enableSorting: false,
        }),
        helper.accessor('phone', {
          header: t('employees-column-phone'),
          enableSorting: false,
          cell: (info) => secondary(info.getValue()),
        }),
        helper.accessor('status', {
          header: t('employees-column-status'),
          enableSorting: false,
          cell: (info) => <EmployeeStatus status={info.getValue()} />,
        }),
        helper.accessor('location', {
          header: t('employees-column-location'),
          enableSorting: false,
          cell: (info) => secondary(info.getValue()),
        }),
        // ISO dates sort correctly as text, so the default sort works.
        helper.accessor('joinedAt', {
          header: t('employees-column-joined'),
          cell: (info) =>
            secondary(
              t('employees-joined-date', {
                date: new Date(info.getValue()),
                formatParams: { date: { dateStyle: 'medium' } },
              }),
            ),
        }),
        // Pinned to the end in employees-table, so actions stay in view.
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
