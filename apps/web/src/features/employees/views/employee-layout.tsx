import { Outlet } from 'react-router';
import { useTypedParams } from 'react-router-typesafe-routes';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/config/routes';
import { useEmployeeQuery } from '../api/employees';
import { EmployeeShell } from '../components/employee-shell';

// The frame of one employee. Each tab loads its own data and shows its own
// loading and error states; the layout only needs the name for the title.
export function EmployeeLayout() {
  const { t } = useTranslate();
  const { id } = useTypedParams(routes.employees.detail);
  // The General tab runs the same query; RTK Query sends one request for both.
  const { data: employee } = useEmployeeQuery(id);

  return (
    <EmployeeShell
      title={employee ? employee.name : t('employee-title')}
      employeeId={id}
    >
      <Outlet />
    </EmployeeShell>
  );
}
