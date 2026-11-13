import { useCallback } from 'react';
import { clearAccessToken } from '../../../shared/api/base/access-token';
import { rtkApi } from '../../../shared/api/base/rtk-api';
import { useAppDispatch } from '../../../shared/hooks/use-app-redux';
import { isRtkApiError } from '../../../shared/utils/api-helpers';
import { useLogoutMutation } from '../api/session';

// Resolves to false when the server call failed. Local sign-out happens
// either way, so a dead session cannot keep the user in the app.
export function useLogout() {
  const dispatch = useAppDispatch();
  const [performLogout, { isLoading }] = useLogoutMutation();

  const logout = useCallback(async (): Promise<boolean> => {
    const result = await performLogout();

    // Cleared before the caller navigates, so the guest middleware
    // no longer finds a cached user.
    clearAccessToken();
    dispatch(rtkApi.util.resetApiState());

    return !isRtkApiError(result);
  }, [dispatch, performLogout]);

  return { logout, isLoading };
}
