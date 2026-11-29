import { ReactNode, useEffect } from 'react';
import { useAppDispatch } from '@/shared/store';
import { subscribeToSessionExpired, baseApi } from '@/shared/api';
import { useNavigate } from 'react-router';
import { routes } from '@/shared/config/routes';

interface SessionExpiryProviderProps {
  children: ReactNode;
}

export function SessionExpiryProvider({
  children,
}: SessionExpiryProviderProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    const handle = () => {
      dispatch(baseApi.util.resetApiState());
      navigate(routes.login.$buildPath({}), { replace: true });
    };
    const unsubscribe = subscribeToSessionExpired(handle);

    return () => {
      unsubscribe();
    };
  }, [dispatch, navigate]);

  return children;
}
