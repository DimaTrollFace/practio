import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '../../../shared/store';
import { sessionApi } from '../api/session';

const selectCurrentUserResult = sessionApi.endpoints.currentUser.select(undefined);

export const selectCurrentUser = createSelector(
  (state: RootState) => state,
  (state) => selectCurrentUserResult(state).data,
);
