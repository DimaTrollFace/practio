import { Chip } from '@mui/material';
import { createColumnHelper } from '@tanstack/react-table';
import { useMemo } from 'react';
import { useTranslate } from '@/shared/i18n';
import { employeesTableFeatures } from '../model/employees-table-features';
import type { Employee } from '../types/employee';

const helper = createColumnHelper<typeof employeesTableFeatures, Employee>();

// Rebuilt only when the language changes, so the table keeps stable columns.
export function useEmployeesColumns() {
  const { t } = useTranslate();

  return useMemo(
    () =>
      helper.columns([
        helper.accessor('name', { header: t('employees-column-name') }),
        helper.accessor('email', { header: t('employees-column-email') }),
        helper.accessor('role', {
          header: t('employees-column-role'),
          cell: (info) => t(`employees-role-${info.getValue()}`),
        }),
        helper.accessor('phone', {
          header: t('employees-column-phone'),
          enableSorting: false,
        }),
        helper.accessor('status', {
          header: t('employees-column-status'),
          enableSorting: false,
          cell: (info) => (
            <Chip
              size="small"
              color={info.getValue() === 'active' ? 'success' : 'default'}
              label={t(`employees-status-${info.getValue()}`)}
            />
          ),
        }),
      ]),
    [t],
  );
}
