import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'react-toastify';
import { isRtkApiError } from '@/shared/api';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/router';
import { useCreateEmployeeMutation } from '../api/employees';
import {
  EmployeeGeneralForm,
  type EmployeeFormResult,
} from '../components/employee-general-form';
import { EmployeeShell } from '../components/employee-shell';
import { LEAVE_WITHOUT_ASKING } from '../components/unsaved-changes-guard';
import {
  type EmployeeInput,
  employeeFormDefaults,
} from '../model/employee-input';

const CONFLICT = 409;

export function EmployeeCreatePage() {
  const { t } = useTranslate();
  const navigate = useNavigate();
  const [createEmployee] = useCreateEmployeeMutation();

  const onSubmit = useCallback(
    async (values: EmployeeInput): Promise<EmployeeFormResult> => {
      const result = await createEmployee(values);

      if (isRtkApiError(result)) {
        if ('code' in result.error && result.error.code === CONFLICT) {
          return { ok: false, errors: { email: 'employee-email-taken' } };
        }

        toast.error(t('employee-create-failed'));
        return { ok: false };
      }

      toast.success(t('employee-created'));
      // Replace: Back from the new employee goes to the list, not to an empty form.
      navigate(
        routes.employees.detail.general.$buildPath({
          params: { id: result.data.id },
        }),
        { replace: true, state: LEAVE_WITHOUT_ASKING },
      );
      return { ok: true };
    },
    [createEmployee, navigate, t],
  );

  return (
    <EmployeeShell title={t('employee-create-title')}>
      <EmployeeGeneralForm
        defaultValues={employeeFormDefaults}
        onSubmit={onSubmit}
        submitLabel={t('employee-create-submit')}
      />
    </EmployeeShell>
  );
}
