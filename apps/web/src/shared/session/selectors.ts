import type { RootState } from '@/shared/store';
import { sessionApi } from './api';

const selectCurrentUserResult = sessionApi.endpoints.currentUser.select();

export const selectCurrentUser = (state: RootState) =>
  selectCurrentUserResult(state).data;
