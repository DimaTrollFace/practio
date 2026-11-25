export function loadProfileLayout() {
  return import('./profile-layout').then((module) => module.ProfileLayout);
}

export function loadProfileGeneralTab() {
  return import('./profile-general-tab').then(
    (module) => module.ProfileGeneralTab,
  );
}

export function loadProfileSecurityTab() {
  return import('./profile-security-tab').then(
    (module) => module.ProfileSecurityTab,
  );
}
