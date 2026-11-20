export function loadClinicSettingsLayout() {
  return import('./views/clinic-settings-layout').then(
    (module) => module.ClinicSettingsLayout,
  );
}

export function loadClinicSettingsGeneralTab() {
  return import('./views/clinic-settings-general-tab').then(
    (module) => module.ClinicSettingsGeneralTab,
  );
}

export { useClinicSettingsQuery } from './api/clinic-settings';
