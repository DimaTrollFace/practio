export function loadForgotPasswordPage() {
  return import('./forgot-password-page').then(
    (module) => module.ForgotPasswordPage,
  );
}

export function loadLoginPage() {
  return import('./login-page').then((module) => module.LoginPage);
}

export function loadResetPasswordPage() {
  return import('./reset-password-page').then(
    (module) => module.ResetPasswordPage,
  );
}
