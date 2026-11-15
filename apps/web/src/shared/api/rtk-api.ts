import { fakeBaseQuery } from '@reduxjs/toolkit/query';
import { createApi } from '@reduxjs/toolkit/query/react';

export type ApiError = {
  code: number;
  data: unknown;
};

export const rtkApi = createApi({
  reducerPath: 'rtkApi',
  baseQuery: fakeBaseQuery<ApiError>(),
  endpoints: () => ({}),
});
