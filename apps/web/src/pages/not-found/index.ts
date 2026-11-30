export function loadNotFoundPage() {
  return import('./not-found-page').then((module) => module.NotFoundPage);
}
