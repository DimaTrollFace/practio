import { sessionApi } from '@/shared/session';
import { store } from '@/shared/store';

// The app loads the signed-in user before any private page renders. Doing
// the same in a test means permission checks see the user from the first
// render, so "disabled" or "hidden" can't pass just because the user hasn't
// loaded yet. Answer /api/auth/me in the fetch mock before calling this.
export async function loadCurrentUser() {
  const request = store.dispatch(sessionApi.endpoints.currentUser.initiate());
  await request;
  request.unsubscribe();
}
