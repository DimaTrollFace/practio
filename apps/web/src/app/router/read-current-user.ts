import { QueryStatus } from '@reduxjs/toolkit/query';
import { store } from '@/app/store';
import { isRtkApiError } from '@/shared/api';
import { sessionApi, type CurrentUser } from '@/entities/session';

const selectCurrentUser = sessionApi.endpoints.currentUser.select();

function checkIsSettled(status: QueryStatus): boolean {
  return status === QueryStatus.fulfilled || status === QueryStatus.rejected;
}

export async function readCurrentUser(): Promise<CurrentUser | null> {
  // RTK Query refetches a failed query on every initiate(). Reading the
  // cache first keeps a guest from calling /me and refresh on each
  // navigation. It also limits initiate() to the first load, so the
  // subscription below is not added again on every route change.
  const { data, status } = selectCurrentUser(store.getState());
  if (checkIsSettled(status)) return data ?? null;

  // Left subscribed, so the cached result does not expire after
  // keepUnusedDataFor. resetApiState() on logout clears it.
  const result = await store.dispatch(
    sessionApi.endpoints.currentUser.initiate(),
  );
  if (isRtkApiError(result) || !result.data) return null;

  return result.data;
}
