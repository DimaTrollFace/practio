import { Button, Grid } from '@mui/material';
import { useCallback, useId } from 'react';
import { yupResolver } from '@hookform/resolvers/yup';
import { FormProvider, useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { type Employee, userErrorCode } from '@/entities/employee';
import { isRtkApiError } from '@/shared/api';
import { InnerPageFooter } from '@/shared/components/inner-page';
import { useTranslate } from '@/shared/i18n';
import { useCreateEmployeeMutation } from '../api/employees-api';
import {
  employeeFormDefaults,
  type EmployeeInput,
  employeeInputSchema,
} from '../utils/employee-input';
import {
  EmployeeGeneralForm,
  type EmployeeFormResult,
} from './employee-general-form';

// Built once: a new resolver each render is wasted work.
const resolver = yupResolver(employeeInputSchema);

export interface EmployeeCreateFormProps {
  /** After the employee is saved; the page decides where to go next. */
  onCreated: (employee: Employee) => void;
  onCancel: () => void;
}

export function EmployeeCreateForm({
  onCreated,
  onCancel,
}: EmployeeCreateFormProps) {
  const { t } = useTranslate();
  const [createEmployee] = useCreateEmployeeMutation();
  // The footer renders outside the <form>; `form` links the submit button.
  const formId = useId();
  const form = useForm({
    defaultValues: employeeFormDefaults,
    resolver,
  });

  const onSubmit = useCallback(
    async (values: EmployeeInput): Promise<EmployeeFormResult> => {
      const result = await createEmployee(values);

      if (isRtkApiError(result)) {
        const data = 'data' in result.error ? result.error.data : undefined;
        const isEmailTaken = userErrorCode(data) === 'user-email-taken';
        if (isEmailTaken) {
          return { isSaved: false, errors: { email: 'employee-email-taken' } };
        }

        toast.error(t('employee-create-failed'));
        return { isSaved: false };
      }

      toast.success(t('employee-created'));
      onCreated(result.data);
      return { isSaved: true };
    },
    [createEmployee, onCreated, t],
  );

  return (
    <FormProvider {...form}>
      <EmployeeGeneralForm id={formId} onSubmit={onSubmit}>
        <InnerPageFooter>
          <Grid container spacing={1.2} sx={{ width: '100%' }}>
            {/* From sm up, `offset: 'auto'` pushes both buttons to the right. */}
            <Grid size={{ xs: 6, sm: 'auto' }} offset={{ sm: 'auto' }}>
              <Button
                fullWidth
                onClick={onCancel}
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
  );
}
