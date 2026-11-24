export function loadPermissionsPage() {
  return import('./permissions-page').then((module) => module.PermissionsPage);
}
