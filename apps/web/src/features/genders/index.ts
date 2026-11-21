export function loadGendersPage() {
  return import('./views/genders-page').then((module) => module.GendersPage);
}

export { useGendersQuery } from './api/genders';
export type { Gender } from './types/gender';
