export function loadPatientsPage() {
  return import('./patients-page').then((module) => module.PatientsPage);
}

export function loadPatientCreatePage() {
  return import('./patient-create-page').then(
    (module) => module.PatientCreatePage,
  );
}

export function loadPatientLayout() {
  return import('./patient-layout').then((module) => module.PatientLayout);
}

export function loadPatientGeneralTab() {
  return import('./patient-general-tab').then(
    (module) => module.PatientGeneralTab,
  );
}
