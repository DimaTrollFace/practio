import { DeleteOutlined } from '@mui/icons-material';
import { Button, Grid } from '@mui/material';
import { Permission } from '@practio/permissions';
import { useCallback, useId } from 'react';
import { yupResolver } from '@hookform/resolvers/yup';
import { FormProvider, useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import type { Patient } from '@/entities/patient';
import { useCheckPermission } from '@/entities/session';
import { isRtkApiError } from '@/shared/api';
import { InnerPageFooter } from '@/shared/components/inner-page';
import { Loading } from '@/shared/components/loading';
import { useTranslate } from '@/shared/i18n';
import { usePatientQuery, useUpdatePatientMutation } from '../api/patients-api';
import { usePatientDelete } from '../hooks/use-patient-delete';
import {
  type PatientInput,
  patientInputSchema,
  toPatientBody,
} from '../utils/patient-input';
import { toPatientFormErrors } from '../utils/patient-server-errors';
import {
  PatientGeneralForm,
  type PatientFormResult,
} from './patient-general-form';
import { PatientLoadError } from './patient-load-error';
import styles from './patient-edit-form.module.scss';

// Built once: a new resolver each render is wasted work.
const resolver = yupResolver(patientInputSchema);

export interface PatientEditFormProps {
  patientId: string;
  onCancel: () => void;
  /** After the patient is deleted; the page decides where to go next. */
  onDeleted: () => void;
}

// Loads the patient itself, like every tab loads its own data.
export function PatientEditForm({
  patientId,
  onCancel,
  onDeleted,
}: PatientEditFormProps) {
  // `currentData` stays while a save refetches the same id, so the form doesn't
  // remount, but is cleared when the id changes: `data` would keep the
  // previous patient's form under the new URL.
  const {
    currentData: patient,
    error,
    isFetching,
    refetch,
  } = usePatientQuery(patientId);

  if (!patient && isFetching) {
    return (
      <div className={styles.loading}>
        <Loading data-testid="patient-loading" />
      </div>
    );
  }

  if (!patient) {
    return <PatientLoadError error={error} onRetry={refetch} />;
  }

  // A different patient starts a fresh form.
  return (
    <PatientEditFormLoaded
      key={patient.id}
      patient={patient}
      onCancel={onCancel}
      onDeleted={onDeleted}
    />
  );
}

interface PatientEditFormLoadedProps
  extends Omit<PatientEditFormProps, 'patientId'> {
  patient: Patient;
}

function PatientEditFormLoaded({
  patient,
  onCancel,
  onDeleted,
}: PatientEditFormLoadedProps) {
  const { t } = useTranslate();
  const checkIsPermitted = useCheckPermission();
  const [updatePatient] = useUpdatePatientMutation();
  // The footer renders outside the <form>; `form` links the submit button.
  const formId = useId();
  const readOnly = !checkIsPermitted(Permission.PatientsWrite);
  const { isDeleteAllowed, onDelete, dialog } = usePatientDelete({
    patient,
    onDeleted,
  });

  // Read once on mount; later refetches don't reset what the user is editing.
  const form = useForm({
    // Drops the id and other fields the form doesn't hold.
    defaultValues: patientInputSchema.cast(patient, { stripUnknown: true }),
    resolver,
  });

  const onSubmit = useCallback(
    async (values: PatientInput): Promise<PatientFormResult> => {
      const result = await updatePatient({
        id: patient.id,
        body: toPatientBody(values),
      });

      if (isRtkApiError(result)) {
        // A field error shows under its field; anything else gets a toast.
        const errors = toPatientFormErrors(result.error);
        if (errors) return { isSaved: false, errors };

        toast.error(t('patient-save-failed'));
        return { isSaved: false };
      }

      toast.success(t('patient-saved'));
      return { isSaved: true };
    },
    [patient.id, t, updatePatient],
  );

  return (
    <FormProvider {...form}>
      <PatientGeneralForm id={formId} onSubmit={onSubmit} readOnly={readOnly}>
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
                data-testid="patient-delete"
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
                data-testid="patient-cancel"
              >
                {t('patient-cancel')}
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
                data-testid="patient-submit"
              >
                {t('patient-save-submit')}
              </Button>
            </Grid>
          </Grid>
        </InnerPageFooter>
      </PatientGeneralForm>
      {dialog}
    </FormProvider>
  );
}
