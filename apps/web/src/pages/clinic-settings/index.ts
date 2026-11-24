export function loadClinicSettingsGeneralTab() {
  return import('./clinic-settings-general-tab').then(
    (module) => module.ClinicSettingsGeneralTab,
  );
}

export function loadClinicSettingsLayout() {
  return import('./clinic-settings-layout').then(
    (module) => module.ClinicSettingsLayout,
  );
}
