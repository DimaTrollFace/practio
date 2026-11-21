import { fakeBaseQuery } from '@reduxjs/toolkit/query';
import { createApi } from '@reduxjs/toolkit/query/react';

export type ApiError = {
  code: number;
  data: unknown;
};

// Cache tags shared across modules. Declared here, not added with
// enhanceEndpoints, so the store's state type includes them and selectors of
// tagged endpoints accept store.getState().
export enum RTK_TAGS {
  // The signed-in user (/me), by id. Saving that user invalidates it.
  CurrentUser = 'CurrentUser',
}

export const rtkApi = createApi({
  reducerPath: 'rtkApi',
  baseQuery: fakeBaseQuery<ApiError>(),
  tagTypes: Object.values(RTK_TAGS),
  endpoints: () => ({}),
});
