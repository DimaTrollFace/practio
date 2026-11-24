import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import { LoginForm } from '@/features/auth';
import { routes } from '@/shared/config/routes';

export function LoginPage() {
  const navigate = useNavigate();
  const openHome = useCallback(() => navigate(routes.$path()), [navigate]);

  return <LoginForm onLoggedIn={openHome} />;
}

export default LoginPage;
