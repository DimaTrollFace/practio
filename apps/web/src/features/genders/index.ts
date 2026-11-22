export function loadGendersPage() {
  return import('./views/genders-page').then((module) => module.GendersPage);
}

export { useSourceGenders } from './hooks/use-source-genders';
export type { Gender } from './types/gender';
