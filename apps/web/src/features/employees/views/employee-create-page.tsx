import { useCallback } from 'react';
import { yupResolver } from '@hookform/resolvers/yup';
import { FormProvider, useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { toast } from 'react-toastify';
import { isRtkApiError } from '@/shared/api';
import { LEAVE_WITHOUT_ASKING } from '@/shared/form';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/router';
import { useCreateEmployeeMutation } from '../api/employees';
import {
  EmployeeGeneralForm,
  type EmployeeFormResult,
} from '../components/employee-general-form';
import { EmployeeShell } from '../components/employee-shell';
import {
  type EmployeeInput,
  employeeFormDefaults,
  employeeInputSchema,
} from '../model/employee-input';

const CONFLICT = 409;

export function EmployeeCreatePage() {
  const { t } = useTranslate();
  const navigate = useNavigate();
  const [createEmployee] = useCreateEmployeeMutation();
  const form = useForm({
    defaultValues: employeeFormDefaults,
    resolver: yupResolver(employeeInputSchema),
  });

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
      <FormProvider {...form}>
        <EmployeeGeneralForm
          onSubmit={onSubmit}
          submitLabel={t('employee-create-submit')}
        />
      </FormProvider>
    </EmployeeShell>
  );
}
