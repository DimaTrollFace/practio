export function loadPatientsPage() {
  return import('./views/patients-page').then((module) => module.PatientsPage);
}

export function loadPatientCreatePage() {
  return import('./views/patient-create-page').then(
    (module) => module.PatientCreatePage,
  );
}

export function loadPatientLayout() {
  return import('./views/patient-layout').then(
    (module) => module.PatientLayout,
  );
}

export function loadPatientGeneralTab() {
  return import('./views/patient-general-tab').then(
    (module) => module.PatientGeneralTab,
  );
}

export { SelectPatient } from './components/select-patient';
export type { SelectPatientProps } from './components/select-patient';
export type { PatientSource } from './types/patient';
export { formatPatientName } from './api/patients';
