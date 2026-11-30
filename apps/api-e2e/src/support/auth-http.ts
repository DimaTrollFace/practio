const REFRESH_COOKIE = 'refreshToken';

// What one auth call returned. The refresh token stays here because fetch does
// not store cookies, and the tests send it back themselves.
export interface AuthHttpResponse {
  status: number;
  body: unknown;
  refreshCookieHeader?: string;
  refreshToken?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export async function login(input: LoginInput): Promise<AuthHttpResponse> {
  return post({ path: '/api/auth/login', body: input });
}

export async function forgotPassword(input: {
  email: string;
}): Promise<AuthHttpResponse> {
  return post({ path: '/api/auth/forgot-password', body: input });
}

export async function resetPassword(input: {
  token: string;
  password: string;
}): Promise<AuthHttpResponse> {
  return post({ path: '/api/auth/reset-password', body: input });
}

// authorization replaces the Bearer header, so a test can send a bad scheme.
export async function currentUser(
  options: {
    accessToken?: string;
    authorization?: string;
    refreshToken?: string;
  } = {},
): Promise<AuthHttpResponse> {
  const headers: Record<string, string> = {};
  if (options.authorization !== undefined) {
    headers.Authorization = options.authorization;
  } else if (options.accessToken) {
    headers.Authorization = `Bearer ${options.accessToken}`;
  }
  if (options.refreshToken) {
    headers.Cookie = `${REFRESH_COOKIE}=${options.refreshToken}`;
  }

  const response = await fetch(apiUrl('/api/auth/me'), { headers });
  return toResponse(response);
}

// GET /api/users is the first route behind @RequirePermissions.
// Without an access token the request goes out unauthenticated.
export async function listUsers(
  input: {
    accessToken?: string;
  } & Record<string, string | number | undefined>,
): Promise<AuthHttpResponse> {
  const { accessToken, ...params } = input;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) query.set(key, String(value));
  }
  const suffix = query.size > 0 ? `?${query}` : '';
  const headers: Record<string, string> = {};
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const response = await fetch(apiUrl(`/api/users${suffix}`), { headers });
  return toResponse(response);
}

// POST /api/users, GET and PATCH /api/users/:id. Without an access token the
// request goes out unauthenticated.
export async function usersRequest(input: {
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  /** After /api/users, e.g. `/${id}`; empty for the collection. */
  path?: string;
  accessToken?: string;
  body?: unknown;
}): Promise<AuthHttpResponse> {
  const { method, path = '', accessToken, body } = input;
  const headers: Record<string, string> = {};
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(apiUrl(`/api/users${path}`), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return toResponse(response);
}

// GET and PATCH /api/clinic-settings. Without an access token the request
// goes out unauthenticated.
export async function clinicSettingsRequest(input: {
  method: 'GET' | 'PATCH';
  accessToken?: string;
  body?: unknown;
}): Promise<AuthHttpResponse> {
  const { method, accessToken, body } = input;
  const headers: Record<string, string> = {};
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(apiUrl('/api/clinic-settings'), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return toResponse(response);
}

// /api/patients and /api/patients/:id. Without an access token the request
// goes out unauthenticated.
export async function patientsRequest(
  input: ResourceRequestInput,
): Promise<AuthHttpResponse> {
  return resourceRequest({ ...input, resource: '/api/patients' });
}

// /api/genders and /api/genders/:id. Without an access token the request
// goes out unauthenticated.
export async function gendersRequest(
  input: ResourceRequestInput,
): Promise<AuthHttpResponse> {
  return resourceRequest({ ...input, resource: '/api/genders' });
}

// /api/appointments and /api/appointments/:id. Without an access token the
// request goes out unauthenticated.
export async function appointmentsRequest(
  input: ResourceRequestInput,
): Promise<AuthHttpResponse> {
  return resourceRequest({ ...input, resource: '/api/appointments' });
}

// GET /api/employee-schedules. Without an access token the request goes out
// unauthenticated.
export async function employeeSchedulesRequest(
  input: Omit<ResourceRequestInput, 'method' | 'path' | 'body'>,
): Promise<AuthHttpResponse> {
  return resourceRequest({
    ...input,
    method: 'GET',
    resource: '/api/employee-schedules',
  });
}

// GET /api/reports/overview. Without an access token the request goes out
// unauthenticated.
export async function reportOverviewRequest(
  input: Omit<ResourceRequestInput, 'method' | 'path' | 'body'>,
): Promise<AuthHttpResponse> {
  return resourceRequest({
    ...input,
    method: 'GET',
    path: '/overview',
    resource: '/api/reports',
  });
}

export interface ResourceRequestInput {
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  /** After the resource, e.g. `/${id}`; empty for the collection. */
  path?: string;
  query?: Record<string, string | number | undefined>;
  accessToken?: string;
  body?: unknown;
}

async function resourceRequest(
  input: ResourceRequestInput & { resource: string },
): Promise<AuthHttpResponse> {
  const { resource, method, path = '', query = {}, accessToken, body } = input;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, String(value));
  }
  const suffix = params.size > 0 ? `?${params}` : '';
  const headers: Record<string, string> = {};
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(apiUrl(`${resource}${path}${suffix}`), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return toResponse(response);
}

export async function changePassword(input: {
  accessToken?: string;
  refreshToken?: string;
  body: { currentPassword: string; newPassword: string };
}): Promise<AuthHttpResponse> {
  return post({ path: '/api/auth/change-password', ...input });
}

export async function refresh(
  refreshToken?: string,
): Promise<AuthHttpResponse> {
  return post({ path: '/api/auth/refresh', refreshToken });
}

export async function logout(refreshToken?: string): Promise<AuthHttpResponse> {
  return post({ path: '/api/auth/logout', refreshToken });
}

function apiUrl(path: string): string {
  const host = process.env.HOST ?? 'localhost';
  const port = process.env.PORT ?? '3000';
  return `http://${host}:${port}${path}`;
}

interface AuthPostInput {
  path: string;
  body?: unknown;
  refreshToken?: string;
  accessToken?: string;
}

async function post(input: AuthPostInput): Promise<AuthHttpResponse> {
  const { path, body, refreshToken, accessToken } = input;
  const headers: Record<string, string> = {};
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (refreshToken) {
    headers.Cookie = `${REFRESH_COOKIE}=${refreshToken}`;
  }

  const response = await fetch(apiUrl(path), {
    method: 'POST',
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return toResponse(response);
}

async function toResponse(response: Response): Promise<AuthHttpResponse> {
  const refreshCookieHeader = response.headers
    .getSetCookie()
    .find((line) => line.startsWith(`${REFRESH_COOKIE}=`));

  return {
    status: response.status,
    body: await readBody(response),
    refreshCookieHeader,
    refreshToken: readRefreshToken(refreshCookieHeader),
  };
}

// Logout answers 204 with an empty body. Anything else is JSON.
async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return undefined;

  return JSON.parse(text) as unknown;
}

// An empty value is a cleared cookie. Logout sends one, and it is not a token.
function readRefreshToken(header: string | undefined): string | undefined {
  if (!header) return undefined;

  const value = header.slice(`${REFRESH_COOKIE}=`.length).split(';', 1)[0];
  if (!value) return undefined;

  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
