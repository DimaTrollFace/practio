import { Outlet } from 'react-router';
import { useTypedParams } from 'react-router-typesafe-routes';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/config/routes';
import { usePatientQuery } from '../api/patients';
import { PatientShell } from '../components/patient-shell';

// The frame of one patient. Each tab loads its own data and shows its own
// loading and error states; the layout only needs the name for the title.
export function PatientLayout() {
  const { t } = useTranslate();
  const { id } = useTypedParams(routes.patients.detail);
  // The General tab runs the same query; RTK Query sends one request for both.
  const { data: patient } = usePatientQuery(id);

  return (
    <PatientShell
      title={patient ? patient.name : t('patient-title')}
      patientId={id}
    >
      <Outlet />
    </PatientShell>
  );
}
