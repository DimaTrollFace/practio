export function loadPermissionsPage() {
  return import('./views/permissions-page').then(
    (module) => module.PermissionsPage,
  );
}
