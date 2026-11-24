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
import { usePatientQuery, useUpdatePatientMutation } from '../api/patients';
import {
  PatientGeneralForm,
  type PatientFormResult,
} from '../components/patient-general-form';
import { PatientLoadError } from '../components/patient-load-error';
import { usePatientDelete } from '../hooks/use-patient-delete';
import {
  type PatientInput,
  patientInputSchema,
  toPatientBody,
} from '../model/patient-input';
import { toPatientFormErrors } from '../model/patient-server-errors';
import type { Patient } from '../types/patient';
import styles from './patient-general-tab.module.scss';

// Built once: a new resolver each render is wasted work.
const resolver = yupResolver(patientInputSchema);

// Loads the patient itself, like every tab loads its own data.
export function PatientGeneralTab() {
  const { id } = useTypedParams(routes.patients.detail);
  // `currentData` stays while a save refetches the same id, so the form doesn't
  // remount, but is cleared when the id changes: `data` would keep the
  // previous patient's form under the new URL.
  const {
    currentData: patient,
    error,
    isFetching,
    refetch,
  } = usePatientQuery(id);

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
  return <PatientGeneralTabForm key={patient.id} patient={patient} />;
}

function PatientGeneralTabForm({ patient }: { patient: Patient }) {
  const { t } = useTranslate();
  const hasPermission = useHasPermission();
  const navigate = useNavigate();
  const [updatePatient] = useUpdatePatientMutation();
  // The footer renders outside the <form>; `form` links the submit button.
  const formId = useId();
  const goBack = useGoBack(routes.patients.$buildPath({}));
  const readOnly = !hasPermission(Permission.PatientsWrite);
  const { canDelete, onDelete, dialog } = usePatientDelete({
    patient,
    // The patient is gone: back to the list, past any unsaved edits.
    onDeleted: () =>
      navigate(routes.patients.$buildPath({}), {
        replace: true,
        state: LEAVE_WITHOUT_ASKING,
      }),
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
        if (!errors) toast.error(t('patient-save-failed'));
        return { ok: false, errors };
      }

      toast.success(t('patient-saved'));
      return { ok: true };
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
                disabled={!canDelete}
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
                onClick={goBack}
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
