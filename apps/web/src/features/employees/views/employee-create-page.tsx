import { Button, Grid } from '@mui/material';
import { useCallback, useId } from 'react';
import { yupResolver } from '@hookform/resolvers/yup';
import { FormProvider, useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { toast } from 'react-toastify';
import { isRtkApiError } from '@/shared/api';
import { LEAVE_WITHOUT_ASKING } from '@/shared/components/unsaved-changes-guard';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/config/routes';
import { useGoBack } from '@/shared/hooks/use-go-back';
import { InnerPageFooter } from '@/shared/components/inner-page';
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

// Built once: a new resolver each render is wasted work.
const resolver = yupResolver(employeeInputSchema);

const CONFLICT = 409;

export function EmployeeCreatePage() {
  const { t } = useTranslate();
  const navigate = useNavigate();
  const [createEmployee] = useCreateEmployeeMutation();
  // The footer renders outside the <form>; `form` links the submit button.
  const formId = useId();
  const goBack = useGoBack(routes.employees.$buildPath({}));
  const form = useForm({
    defaultValues: employeeFormDefaults,
    resolver,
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
        <EmployeeGeneralForm id={formId} onSubmit={onSubmit}>
          <InnerPageFooter>
            <Grid container spacing={1.2} sx={{ width: '100%' }}>
              {/* From sm up, `offset: 'auto'` pushes both buttons to the right. */}
              <Grid size={{ xs: 6, sm: 'auto' }} offset={{ sm: 'auto' }}>
                <Button
                  fullWidth
                  onClick={goBack}
                  variant="outlined"
                  data-testid="employee-cancel"
                >
                  {t('employee-cancel')}
                </Button>
              </Grid>
              <Grid size={{ xs: 6, sm: 'auto' }}>
                <Button
                  fullWidth
                  type="submit"
                  form={formId}
                  variant="contained"
                  loading={form.formState.isSubmitting}
                  data-testid="employee-submit"
                >
                  {t('employee-create-submit')}
                </Button>
              </Grid>
            </Grid>
          </InnerPageFooter>
        </EmployeeGeneralForm>
      </FormProvider>
    </EmployeeShell>
  );
}
