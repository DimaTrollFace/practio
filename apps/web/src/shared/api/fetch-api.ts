import createClient from 'openapi-fetch';
import { accessTokenMiddleware } from './access-token-middleware';
import { refreshTokenMiddleware } from './refresh-token-middleware';
import type { paths } from './schema';

// Paths already include `/api`, which Vite proxies to the Nest API.
// Credentials send the httpOnly refresh cookie.
export const fetchApi = createClient<paths>({
  baseUrl: window.location.origin,
  credentials: 'include',
});

// Access token first, so the refresh middleware clones a request that already has the header.
fetchApi.use(accessTokenMiddleware);
fetchApi.use(refreshTokenMiddleware);
