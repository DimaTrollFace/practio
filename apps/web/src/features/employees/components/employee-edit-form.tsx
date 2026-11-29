import { DeleteOutlined } from '@mui/icons-material';
import { Button, Grid } from '@mui/material';
import { Permission } from '@practio/permissions';
import { useCallback, useId } from 'react';
import { yupResolver } from '@hookform/resolvers/yup';
import { FormProvider, useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { type EmployeeDetails, userErrorCode } from '@/entities/employee';
import { useCheckPermission } from '@/entities/session';
import { isRtkApiError } from '@/shared/api';
import { InnerPageFooter } from '@/shared/components/inner-page';
import { Loading } from '@/shared/components/loading';
import { useTranslate } from '@/shared/i18n';
import {
  useEmployeeQuery,
  useUpdateEmployeeMutation,
} from '../api/employees-api';
import { useEmployeeDelete } from '../hooks/use-employee-delete';
import {
  type EmployeeInput,
  employeeInputSchema,
} from '../utils/employee-input';
import {
  EmployeeGeneralForm,
  type EmployeeFormResult,
} from './employee-general-form';
import { EmployeeLoadError } from './employee-load-error';
import styles from './employee-edit-form.module.scss';

// Built once: a new resolver each render is wasted work.
const resolver = yupResolver(employeeInputSchema);

export interface EmployeeEditFormProps {
  employeeId: string;
  onCancel: () => void;
  /** After the employee is deleted; the page decides where to go next. */
  onDeleted: () => void;
}

// Loads the employee itself, like every tab loads its own data.
export function EmployeeEditForm({
  employeeId,
  onCancel,
  onDeleted,
}: EmployeeEditFormProps) {
  // `data` stays while a save refetches, so the form doesn't remount.
  const {
    data: employee,
    error,
    isLoading,
    refetch,
  } = useEmployeeQuery(employeeId);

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
  return (
    <EmployeeEditFormLoaded
      key={employee.id}
      employee={employee}
      onCancel={onCancel}
      onDeleted={onDeleted}
    />
  );
}

interface EmployeeEditFormLoadedProps
  extends Omit<EmployeeEditFormProps, 'employeeId'> {
  employee: EmployeeDetails;
}

function EmployeeEditFormLoaded({
  employee,
  onCancel,
  onDeleted,
}: EmployeeEditFormLoadedProps) {
  const { t } = useTranslate();
  const checkIsPermitted = useCheckPermission();
  const [updateEmployee] = useUpdateEmployeeMutation();
  // The footer renders outside the <form>; `form` links the submit button.
  const formId = useId();
  const readOnly = !checkIsPermitted(Permission.EmployeesWrite);
  const { isDeleteAllowed, onDelete, dialog } = useEmployeeDelete({
    employee,
    onDeleted,
  });

  // Read once on mount; later refetches don't reset what the user is editing.
  const form = useForm({
    // Keeps only the form's fields, trimmed like the schema expects.
    defaultValues: employeeInputSchema.cast(employee, { stripUnknown: true }),
    resolver,
  });

  const onSubmit = useCallback(
    async (values: EmployeeInput): Promise<EmployeeFormResult> => {
      // The email is fixed once the user is created; the API refuses it.
      const { firstName, lastName, role } = values;
      const body = { firstName, lastName, role };
      const result = await updateEmployee({ id: employee.id, body });

      if (isRtkApiError(result)) {
        const data = 'data' in result.error ? result.error.data : undefined;
        const code = userErrorCode(data);

        if (code === 'user-last-admin') {
          // The id is the toast's element id, which e2e tests find it by.
          toast.error(t('employee-last-admin'), {
            toastId: 'employee-last-admin',
          });
          return { isSaved: false };
        }

        toast.error(t('employee-save-failed'));
        return { isSaved: false };
      }

      toast.success(t('employee-saved'));
      return { isSaved: true };
    },
    [employee.id, t, updateEmployee],
  );

  return (
    <FormProvider {...form}>
      <EmployeeGeneralForm
        id={formId}
        onSubmit={onSubmit}
        readOnly={readOnly}
        isEmailReadOnly
      >
        <InnerPageFooter>
          <Grid container spacing={1.2} sx={{ width: '100%' }}>
            <Grid size={{ xs: 6, sm: 'auto' }}>
              <Button
                fullWidth
                variant="outlined"
                color="error"
                startIcon={<DeleteOutlined />}
                disabled={!isDeleteAllowed}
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
                onClick={onCancel}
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
