import { sessionApi } from '../../features/auth';
import type { CurrentUser } from '../../features/auth';
import { store } from '../../shared/store';
import { isRtkApiError } from '../../shared/utils/api-helpers';

export async function readCurrentUser(): Promise<CurrentUser | null> {
  const request = store.dispatch(sessionApi.endpoints.currentUser.initiate());
  request.unsubscribe();

  const result = await request;
  if (isRtkApiError(result) || !result.data) return null;

  return result.data;
}
