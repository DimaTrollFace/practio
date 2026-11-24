import { DeleteOutlined } from '@mui/icons-material';
import { Button, Grid } from '@mui/material';
import { Permission } from '@practio/permissions';
import { useCallback, useId } from 'react';
import { yupResolver } from '@hookform/resolvers/yup';
import { FormProvider, useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router';
import { useTypedParams } from 'react-router-typesafe-routes';
import { isRtkApiError } from '@/shared/api';
import { LEAVE_WITHOUT_ASKING } from '@/shared/components/unsaved-changes-guard';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/config/routes';
import { useGoBack } from '@/shared/hooks/use-go-back';
import { useHasPermission } from '@/shared/session';
import { InnerPageFooter } from '@/shared/components/inner-page';
import { Loading } from '@/shared/components/loading';
import { useEmployeeQuery, useUpdateEmployeeMutation } from '../api/employees';
import { EmployeeLoadError } from '../components/employee-load-error';
import {
  EmployeeGeneralForm,
  type EmployeeFormResult,
} from '../components/employee-general-form';
import { useEmployeeDelete } from '../hooks/use-employee-delete';
import {
  type EmployeeInput,
  employeeInputSchema,
} from '../model/employee-input';
import type { EmployeeDetails } from '../types/employee';
import styles from './employee-general-tab.module.scss';

// Built once: a new resolver each render is wasted work.
const resolver = yupResolver(employeeInputSchema);

const CONFLICT = 409;

// Loads the employee itself, like every tab loads its own data.
export function EmployeeGeneralTab() {
  const { id } = useTypedParams(routes.employees.detail);
  // `data` stays while a save refetches, so the form doesn't remount.
  const { data: employee, error, isLoading, refetch } = useEmployeeQuery(id);

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <Loading data-testid="employee-loading" />
      </div>
    );
  }

  if (!employee) {
    return <EmployeeLoadError error={error} onRetry={refetch} />;
  }

  // A different employee starts a fresh form.
  return <EmployeeGeneralTabForm key={employee.id} employee={employee} />;
}

function EmployeeGeneralTabForm({ employee }: { employee: EmployeeDetails }) {
  const { t } = useTranslate();
  const hasPermission = useHasPermission();
  const navigate = useNavigate();
  const [updateEmployee] = useUpdateEmployeeMutation();
  // The footer renders outside the <form>; `form` links the submit button.
  const formId = useId();
  const goBack = useGoBack(routes.employees.$buildPath({}));
  const readOnly = !hasPermission(Permission.EmployeesWrite);
  const { canDelete, onDelete, dialog } = useEmployeeDelete({
    employee,
    // The employee is gone: back to the list, past any unsaved edits.
    onDeleted: () =>
      navigate(routes.employees.$buildPath({}), {
        replace: true,
        state: LEAVE_WITHOUT_ASKING,
      }),
  });

  // Read once on mount; later refetches don't reset what the user is editing.
  const form = useForm({
    // Keeps only the form's fields, trimmed like the schema expects.
    defaultValues: employeeInputSchema.cast(employee, { stripUnknown: true }),
    resolver,
  });

  const onSubmit = useCallback(
    async (values: EmployeeInput): Promise<EmployeeFormResult> => {
      const result = await updateEmployee({ id: employee.id, body: values });

      if (isRtkApiError(result)) {
        if ('code' in result.error && result.error.code === CONFLICT) {
          return { ok: false, errors: { email: 'employee-email-taken' } };
        }

        toast.error(t('employee-save-failed'));
        return { ok: false };
      }

      toast.success(t('employee-saved'));
      return { ok: true };
    },
    [employee.id, t, updateEmployee],
  );

  return (
    <FormProvider {...form}>
      <EmployeeGeneralForm id={formId} onSubmit={onSubmit} readOnly={readOnly}>
        <InnerPageFooter>
          <Grid container spacing={1.2} sx={{ width: '100%' }}>
            <Grid size={{ xs: 6, sm: 'auto' }}>
              <Button
                fullWidth
                variant="outlined"
                color="error"
                startIcon={<DeleteOutlined />}
                disabled={!canDelete}
                onClick={onDelete}
                data-testid="employee-delete"
              >
                {t('action-delete')}
              </Button>
            </Grid>
            {/* From sm up, `offset: 'auto'` pushes Cancel and Save to the right. */}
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
            <Grid size={{ xs: 12, sm: 'auto' }}>
              <Button
                fullWidth
                type="submit"
                form={formId}
                variant="contained"
                loading={form.formState.isSubmitting}
                disabled={readOnly}
                data-testid="employee-submit"
              >
                {t('employee-save-submit')}
              </Button>
            </Grid>
          </Grid>
        </InnerPageFooter>
      </EmployeeGeneralForm>
      {dialog}
    </FormProvider>
  );
}
