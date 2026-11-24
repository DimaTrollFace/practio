import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import type { Employee } from '@/entities/employee';
import { EmployeeCreateForm, EmployeeShell } from '@/features/employees';
import { LEAVE_WITHOUT_ASKING } from '@/shared/components/unsaved-changes-guard';
import { routes } from '@/shared/config/routes';
import { useGoBack } from '@/shared/hooks/use-go-back';
import { useTranslate } from '@/shared/i18n';

export function EmployeeCreatePage() {
  const { t } = useTranslate();
  const navigate = useNavigate();
  const goBack = useGoBack(routes.employees.$buildPath({}));

  // Replace: Back from the new employee goes to the list, not to an empty form.
  const openCreated = useCallback(
    (employee: Employee) =>
      navigate(
        routes.employees.detail.general.$buildPath({
          params: { id: employee.id },
        }),
        { replace: true, state: LEAVE_WITHOUT_ASKING },
      ),
    [navigate],
  );

  return (
    <EmployeeShell title={t('employee-create-title')}>
      <EmployeeCreateForm onCreated={openCreated} onCancel={goBack} />
    </EmployeeShell>
  );
}
