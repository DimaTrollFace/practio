export { selectCurrentUser } from './selectors/session';
export { sessionApi, useCurrentUserQuery } from './api/session';
export { useLogout } from './hooks/use-logout';
export { formatFullName, formatInitials } from './model/full-name';
export type { CurrentUser } from './types/session';

export function loadLoginPage() {
  return import('./views/login-page').then((module) => module.LoginPage);
}

export function loadForgotPasswordPage() {
  return import('./views/forgot-password-page').then(
    (module) => module.ForgotPasswordPage,
  );
}

export function loadResetPasswordPage() {
  return import('./views/reset-password-page').then(
    (module) => module.ResetPasswordPage,
  );
}
