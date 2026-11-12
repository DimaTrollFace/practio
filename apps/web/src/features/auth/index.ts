export { selectCurrentUser } from './selectors/session';
export { sessionApi } from './api/session';
export type { CurrentUser } from './types/session';

export function loadLoginPage() {
  return import('./views/login-page').then((module) => module.LoginPage);
}