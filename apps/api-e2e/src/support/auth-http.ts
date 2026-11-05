import axios, { type AxiosResponse } from 'axios';

const REFRESH_COOKIE = 'refreshToken';

// What one auth call returned. The refresh token stays here because axios does
// not store cookies, and the tests send it back themselves.
export interface AuthHttpResponse {
  status: number;
  body: unknown;
  refreshCookieHeader?: string;
  refreshToken?: string;
}

export async function login(
  email: string,
  password: string,
): Promise<AuthHttpResponse> {
  const response = await axios.post(
    '/api/auth/login',
    { email, password },
    { validateStatus: () => true },
  );
  return toResponse(response);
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

  const response = await axios.get('/api/auth/me', {
    headers,
    validateStatus: () => true,
  });
  return toResponse(response);
}

export async function refresh(refreshToken?: string): Promise<AuthHttpResponse> {
  return post('/api/auth/refresh', undefined, refreshToken);
}

export async function logout(refreshToken?: string): Promise<AuthHttpResponse> {
  return post('/api/auth/logout', undefined, refreshToken);
}

async function post(
  url: string,
  body: unknown,
  refreshToken?: string,
): Promise<AuthHttpResponse> {
  const response = await axios.post(url, body, {
    headers: refreshToken
      ? { Cookie: `${REFRESH_COOKIE}=${refreshToken}` }
      : undefined,
    validateStatus: () => true,
  });
  return toResponse(response);
}

function toResponse(response: AxiosResponse): AuthHttpResponse {
  const refreshCookieHeader = setCookieLines(response).find((line) =>
    line.startsWith(`${REFRESH_COOKIE}=`),
  );

  return {
    status: response.status,
    body: response.data,
    refreshCookieHeader,
    refreshToken: readRefreshToken(refreshCookieHeader),
  };
}

function setCookieLines(response: AxiosResponse): string[] {
  if (typeof response.headers.getSetCookie === 'function') {
    return response.headers.getSetCookie();
  }

  const raw = response.headers['set-cookie'];
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw === 'string') return [raw];
  return [];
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
