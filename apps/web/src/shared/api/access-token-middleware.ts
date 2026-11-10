import type { Middleware } from 'openapi-fetch';
import { readAccessToken } from './access-token';

export const accessTokenMiddleware: Middleware = {
  onRequest({ request }) {
    const token = readAccessToken();
    if (!token) return request;

    request.headers.set('Authorization', `Bearer ${token}`);
    return request;
  },
};
