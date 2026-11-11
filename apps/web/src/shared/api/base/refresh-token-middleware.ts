import type { Middleware } from 'openapi-fetch';
import { readAccessToken } from './access-token';
import { refreshAccessToken } from './refresh-access-token';

const skippedPaths = new Set([
  '/api/auth/login',
  '/api/auth/logout',
  '/api/auth/refresh',
  '/api/auth/forgot-password',
  '/api/auth/reset-password',
]);

const pendingRetries = new Map<string, Request>();

export const refreshTokenMiddleware: Middleware = {
  onRequest({ request, schemaPath, id }) {
    if (skippedPaths.has(schemaPath)) return request;

    pendingRetries.set(id, request.clone());
    return request;
  },

  async onResponse({ response, schemaPath, id }) {
    const retry = pendingRetries.get(id);
    pendingRetries.delete(id);

    if (response.status !== 401 || !retry || skippedPaths.has(schemaPath)) {
      return response;
    }

    const refreshed = await refreshAccessToken();

    const token = readAccessToken();
    if (!refreshed || !token) return response;

    retry.headers.set('Authorization', `Bearer ${token}`);
    const result = await fetch(retry);

    return result;
  },

  onError({ id }) {
    pendingRetries.delete(id);
  },
};
