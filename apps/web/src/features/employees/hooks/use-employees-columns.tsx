import { Typography } from '@mui/material';
import { createColumnHelper } from '@tanstack/react-table';
import { useMemo } from 'react';
import { useTranslate } from '@/shared/i18n';
import { EmployeeStatus } from '../components/employee-status';
import { employeesTableFeatures } from '../model/employees-table-features';
import type { Employee } from '../types/employee';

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
        helper.accessor('email', {
          header: t('employees-column-email'),
          cell: (info) => secondary(info.getValue()),
        }),
        helper.accessor('role', {
          header: t('employees-column-role'),
          cell: (info) => t(`employees-role-${info.getValue()}`),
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
      ]),
    [t],
  );
}
