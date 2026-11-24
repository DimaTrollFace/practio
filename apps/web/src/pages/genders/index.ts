export function loadGendersPage() {
  return import('./genders-page').then((module) => module.GendersPage);
}
