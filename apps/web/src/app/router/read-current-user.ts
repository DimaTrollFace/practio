import { QueryStatus } from '@reduxjs/toolkit/query';
import { sessionApi } from '@/shared/session/api';
import type { CurrentUser } from '@/shared/session/types';
import { store } from '@/shared/store';
import { isRtkApiError } from '@/shared/utils/api-helpers';

const selectCurrentUser = sessionApi.endpoints.currentUser.select();

function isSettled(status: QueryStatus): boolean {
  return status === QueryStatus.fulfilled || status === QueryStatus.rejected;
}

export async function readCurrentUser(): Promise<CurrentUser | null> {
  // RTK Query refetches a failed query on every initiate(). Reading the
  // cache first keeps a guest from calling /me and refresh on each
  // navigation. It also limits initiate() to the first load, so the
  // subscription below is not added again on every route change.
  const { data, status } = selectCurrentUser(store.getState());
  if (isSettled(status)) return data ?? null;

  // Left subscribed, so the cached result does not expire after
  // keepUnusedDataFor. resetApiState() on logout clears it.
  const result = await store.dispatch(
    sessionApi.endpoints.currentUser.initiate(),
  );
  if (isRtkApiError(result) || !result.data) return null;

  return result.data;
}
