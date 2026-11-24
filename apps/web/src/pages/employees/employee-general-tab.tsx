import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import { useTypedParams } from 'react-router-typesafe-routes';
import { EmployeeEditForm } from '@/features/employees';
import { LEAVE_WITHOUT_ASKING } from '@/shared/components/unsaved-changes-guard';
import { routes } from '@/shared/config/routes';
import { useGoBack } from '@/shared/hooks/use-go-back';

export function EmployeeGeneralTab() {
  const { id } = useTypedParams(routes.employees.detail);
  const navigate = useNavigate();
  const goBack = useGoBack(routes.employees.$buildPath({}));

  // The employee is gone: back to the list, past any unsaved edits.
  const leaveDeleted = useCallback(
    () =>
      navigate(routes.employees.$buildPath({}), {
        replace: true,
        state: LEAVE_WITHOUT_ASKING,
      }),
    [navigate],
  );

  return (
    <EmployeeEditForm
      employeeId={id}
      onCancel={goBack}
      onDeleted={leaveDeleted}
    />
  );
}
