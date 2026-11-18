import { Outlet } from 'react-router';
import { useTypedParams } from 'react-router-typesafe-routes';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/router';
import { EmployeeShell } from '../components/employee-shell';

// The frame of one employee; the matched tab renders in the outlet.
export function EmployeeLayout() {
  const { t } = useTranslate();
  const { id } = useTypedParams(routes.employees.detail);

  return (
    <EmployeeShell title={t('employee-title')} employeeId={id}>
      <Outlet />
    </EmployeeShell>
  );
}
