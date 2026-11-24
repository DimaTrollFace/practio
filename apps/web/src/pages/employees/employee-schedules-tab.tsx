import { useTypedParams } from 'react-router-typesafe-routes';
import { routes } from '@/shared/config/routes';
import { EmployeeSchedules } from '@/features/employees';

export function EmployeeSchedulesTab() {
  const { id } = useTypedParams(routes.employees.detail);

  return <EmployeeSchedules employeeId={id} />;
}
