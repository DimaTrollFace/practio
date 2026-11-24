import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import { useTypedSearchParams } from 'react-router-typesafe-routes';
import { ResetPasswordForm } from '@/features/auth';
import { routes } from '@/shared/config/routes';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [{ token }] = useTypedSearchParams(routes.resetPassword);
  const openLogin = useCallback(
    () => navigate(routes.login.$path()),
    [navigate],
  );

  const resetToken = token?.trim() ?? '';

  return <ResetPasswordForm token={resetToken} onReset={openLogin} />;
}
