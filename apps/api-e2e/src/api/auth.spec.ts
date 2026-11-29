import { randomUUID } from 'node:crypto';
import { Cookie } from 'tough-cookie';
import {
  type AuthHttpResponse,
  changePassword,
  currentUser,
  forgotPassword,
  listUsers,
  login,
  logout,
  refresh,
  resetPassword,
} from '../support/auth-http';
import {
  countPasswordResetTokens,
  databaseNames,
  deleteSeededUser,
  seedPasswordResetToken,
  seedUser,
} from '@practio/testing-db';

const database = databaseNames.e2e;

describe('auth session', () => {
  it('logs in, reads the current user, refreshes, and logs out', async () => {
    const user = await seedUser(database, { role: 'nurse' });

    try {
      const loggedIn = await login({
        email: user.email,
        password: user.password,
      });

      expect(loggedIn.status).toBe(200);
      const accessToken = expectAccessToken(loggedIn.body);
      expect(loggedIn.refreshToken).toEqual(expect.any(String));
      expectRefreshCookie(loggedIn.refreshCookieHeader);

      const me = await currentUser({ accessToken });

      expect(me.status).toBe(200);
      expect(me.body).toEqual({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      });

      // The nurse role grants employees:read, which GET /users requires.
      const users = await listUsers({ accessToken, search: user.email });

      expect(users.status).toBe(200);
      expect(users.body).toMatchObject({
        items: [expect.objectContaining({ id: user.id, role: 'nurse' })],
      });

      const rotated = await refresh(loggedIn.refreshToken);

      expect(rotated.status).toBe(200);
      const refreshedAccessToken = expectAccessToken(rotated.body);
      // The access token has no unique id, so a refresh in the same second can
      // repeat it. The new refresh cookie is the rotation this test locks in.
      expect(rotated.refreshToken).toEqual(expect.any(String));
      expect(rotated.refreshToken).not.toBe(loggedIn.refreshToken);
      expectRefreshCookie(rotated.refreshCookieHeader);

      const meAfterRefresh = await currentUser({
        accessToken: refreshedAccessToken,
      });

      expect(meAfterRefresh.status).toBe(200);
      expect(meAfterRefresh.body).toEqual({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      });

      const ended = await logout(rotated.refreshToken);

      expect(ended.status).toBe(204);
      expectClearedRefreshCookie(ended.refreshCookieHeader);
      expect(ended.refreshToken).toBeUndefined();

      const reused = await refresh(rotated.refreshToken);

      expect(reused.status).toBe(401);
      expect(reused.body).toEqual({
        statusCode: 401,
        code: 'INVALID_REFRESH_TOKEN',
        message: 'Invalid refresh token',
      });

      const meAfterLogout = await currentUser({
        accessToken: refreshedAccessToken,
      });

      expect(meAfterLogout.status).toBe(200);
      expect(meAfterLogout.body).toEqual({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      });
    } finally {
      await deleteSeededUser(database, user.id);
    }
  });

  // Two tabs can race on one refresh, so the token just replaced is honoured
  // for a few seconds.
  it('accepts the token just replaced once more, inside the grace window', async () => {
    const user = await seedUser(database);

    try {
      const loggedIn = await login({
        email: user.email,
        password: user.password,
      });
      expect((await refresh(loggedIn.refreshToken)).status).toBe(200);

      const raced = await refresh(loggedIn.refreshToken);

      expect(raced.status).toBe(200);
      expectAccessToken(raced.body);
    } finally {
      await deleteSeededUser(database, user.id);
    }
  });

  // An older token showing up means it was stolen: end the whole login.
  it('revokes the whole login when an older refresh token comes back', async () => {
    const user = await seedUser(database);

    try {
      const loggedIn = await login({
        email: user.email,
        password: user.password,
      });
      const first = await refresh(loggedIn.refreshToken);
      const second = await refresh(first.refreshToken);
      expect(second.status).toBe(200);

      const stolen = await refresh(loggedIn.refreshToken);
      const latest = await refresh(second.refreshToken);

      expect(stolen.status).toBe(401);
      expect(latest.status).toBe(401);
      expect(latest.body).toMatchObject({ code: 'INVALID_REFRESH_TOKEN' });
    } finally {
      await deleteSeededUser(database, user.id);
    }
  });

  it('rejects GET /me once the account is deleted', async () => {
    const user = await seedUser(database);
    const loggedIn = await login({
      email: user.email,
      password: user.password,
    });
    const accessToken = expectAccessToken(loggedIn.body);

    await deleteSeededUser(database, user.id);
    const me = await currentUser({ accessToken });

    expect(me.status).toBe(401);
    expect(me.body).toMatchObject({ statusCode: 401, code: 'USER_NOT_FOUND' });
  });
});

// Login allows 5 attempts per email from one IP every 15 minutes (and 30 per
// email from all IPs). The per-IP limit is
// raised for e2e (THROTTLE_IP_LIMIT), so only the email limit is exercised.
describe('rejected auth requests', () => {
  it('rejects a wrong password without setting a cookie', async () => {
    const user = await seedUser(database);

    try {
      const response = await login({
        email: user.email,
        password: 'wrong-password',
      });

      expectInvalidCredentials(response);
    } finally {
      await deleteSeededUser(database, user.id);
    }
  });

  it('rejects an unknown email the same way', async () => {
    const response = await login({
      email: `missing-${randomUUID()}@example.com`,
      password: 'secret',
    });

    expectInvalidCredentials(response);
  });

  it('rejects a login body whose email is not an address', async () => {
    const response = await login({
      email: 'not-an-email',
      password: 'secret',
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message: ['email must be an email'],
      error: 'Bad Request',
      statusCode: 400,
    });
    expect(response.refreshCookieHeader).toBeUndefined();
  });

  it('logs in when the email has different case and surrounding spaces', async () => {
    const user = await seedUser(database);

    try {
      const loggedIn = await login({
        email: ` ${user.email.toUpperCase()} `,
        password: user.password,
      });

      expect(loggedIn.status).toBe(200);
      const accessToken = expectAccessToken(loggedIn.body);
      const me = await currentUser({ accessToken });

      expect(me.status).toBe(200);
      expect(me.body).toEqual({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      });
    } finally {
      await deleteSeededUser(database, user.id);
    }
  });

  it.each([
    ['no header', {}],
    ['a non-Bearer scheme', { authorization: 'Token abc' }],
    ['a garbage bearer token', { authorization: 'Bearer not-a-jwt' }],
  ])('rejects GET /me with %s', async (_label, options) => {
    const response = await currentUser(options);

    expectUnauthorized(response);
  });

  it('rejects GET /me when only the refresh cookie is sent', async () => {
    const user = await seedUser(database);

    try {
      const loggedIn = await login({
        email: user.email,
        password: user.password,
      });

      expect(loggedIn.status).toBe(200);
      const response = await currentUser({
        refreshToken: loggedIn.refreshToken,
      });

      expectUnauthorized(response);
    } finally {
      await deleteSeededUser(database, user.id);
    }
  });

  it('rejects refresh when the refresh cookie is missing', async () => {
    const response = await refresh();

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      statusCode: 401,
      code: 'INVALID_REFRESH_TOKEN',
      message: 'Invalid refresh token',
    });
  });

  it('logs out when the refresh cookie is missing', async () => {
    const response = await logout();

    expect(response.status).toBe(204);
  });

  it('rejects the sixth login for one email from one IP', async () => {
    const email = `limited-${randomUUID()}@example.com`;

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await login({ email, password: 'wrong-password' });

      expect(response.status).toBe(401);
    }

    const blocked = await login({ email, password: 'wrong-password' });

    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({
      statusCode: 429,
      message: 'Too Many Requests',
    });
  });
});

describe('forgot password', () => {
  it('answers the same way for a known and an unknown email', async () => {
    const user = await seedUser(database);
    const unknownEmail = `missing-${randomUUID()}@example.com`;
    const message = 'If an account exists, we sent a reset link.';

    try {
      const known = await forgotPassword({ email: user.email });
      const unknown = await forgotPassword({ email: unknownEmail });

      expect(known.status).toBe(202);
      expect(unknown.status).toBe(202);
      expect(known.body).toEqual({ message });
      expect(unknown.body).toEqual(known.body);
      // The token is written after the response, so wait for it.
      await expect
        .poll(() => countPasswordResetTokens(database, user.id))
        .toBe(1);
    } finally {
      await deleteSeededUser(database, user.id);
    }
  });

  it('rejects the sixth request for one email', async () => {
    const email = `limited-${randomUUID()}@example.com`;

    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect((await forgotPassword({ email })).status).toBe(202);
    }

    const blocked = await forgotPassword({ email });

    expect(blocked.status).toBe(429);
  });
});

const NEW_PASSWORD = 'new-secret';

function expectInvalidResetToken(response: AuthHttpResponse): void {
  expect(response.status).toBe(400);
  expect(response.body).toEqual({
    statusCode: 400,
    code: 'INVALID_PASSWORD_RESET_TOKEN',
    message: 'Invalid or expired reset token.',
  });
}

describe('reset password', () => {
  it('rejects an expired token and keeps the old password', async () => {
    const user = await seedUser(database);

    try {
      const reset = await seedPasswordResetToken(database, user.id, {
        expiresAt: new Date(Date.now() - 1000),
      });
      const response = await resetPassword({
        token: reset.rawToken,
        password: NEW_PASSWORD,
      });

      expectInvalidResetToken(response);
      const loggedIn = await login({
        email: user.email,
        password: user.password,
      });
      expect(loggedIn.status).toBe(200);
    } finally {
      await deleteSeededUser(database, user.id);
    }
  });

  it('rejects a token that was already used', async () => {
    const user = await seedUser(database);

    try {
      const reset = await seedPasswordResetToken(database, user.id);
      const first = await resetPassword({
        token: reset.rawToken,
        password: NEW_PASSWORD,
      });
      expect(first.status).toBe(204);

      const second = await resetPassword({
        token: reset.rawToken,
        password: 'third-secret',
      });

      expectInvalidResetToken(second);
      const loggedIn = await login({
        email: user.email,
        password: NEW_PASSWORD,
      });
      expect(loggedIn.status).toBe(200);
    } finally {
      await deleteSeededUser(database, user.id);
    }
  });

  it('rejects a garbage token', async () => {
    const user = await seedUser(database);

    try {
      await seedPasswordResetToken(database, user.id);
      const response = await resetPassword({
        token: 'not-a-reset-token',
        password: NEW_PASSWORD,
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        statusCode: 400,
        code: 'INVALID_PASSWORD_RESET_TOKEN',
        message: 'Invalid or expired reset token.',
      });

      const loggedIn = await login({
        email: user.email,
        password: user.password,
      });

      expect(loggedIn.status).toBe(200);
    } finally {
      await deleteSeededUser(database, user.id);
    }
  });

  it('rejects the current password and the old password still logs in', async () => {
    const user = await seedUser(database, { password: 'long-secret' });

    try {
      const reset = await seedPasswordResetToken(database, user.id);
      const response = await resetPassword({
        token: reset.rawToken,
        password: user.password,
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        statusCode: 400,
        code: 'PASSWORD_UNCHANGED',
        message: 'Choose a different password.',
      });

      const loggedIn = await login({
        email: user.email,
        password: user.password,
      });

      expect(loggedIn.status).toBe(200);
    } finally {
      await deleteSeededUser(database, user.id);
    }
  });

  it('sets the new password and revokes the existing refresh session', async () => {
    const user = await seedUser(database);

    try {
      const loggedIn = await login({
        email: user.email,
        password: user.password,
      });
      const reset = await seedPasswordResetToken(database, user.id);
      const response = await resetPassword({
        token: reset.rawToken,
        password: NEW_PASSWORD,
      });

      expect(response.status).toBe(204);
      expect(response.body).toBeUndefined();

      const withNewPassword = await login({
        email: user.email,
        password: NEW_PASSWORD,
      });
      const withOldPassword = await login({
        email: user.email,
        password: user.password,
      });
      const reused = await refresh(loggedIn.refreshToken);

      expect(withNewPassword.status).toBe(200);
      expect(withOldPassword.status).toBe(401);
      expect(reused.status).toBe(401);
      expect(reused.body).toEqual({
        statusCode: 401,
        code: 'INVALID_REFRESH_TOKEN',
        message: 'Invalid refresh token',
      });
    } finally {
      await deleteSeededUser(database, user.id);
    }
  });
});

describe('change password', () => {
  const CHANGED_PASSWORD = 'changed-secret';

  async function signIn(email: string, password: string) {
    const loggedIn = await login({ email, password });
    expect(loggedIn.status).toBe(200);

    return {
      accessToken: expectAccessToken(loggedIn.body),
      refreshToken: loggedIn.refreshToken,
    };
  }

  it('changes the password and signs out only the other devices', async () => {
    const user = await seedUser(database);

    try {
      const thisDevice = await signIn(user.email, user.password);
      const otherDevice = await signIn(user.email, user.password);

      const response = await changePassword({
        ...thisDevice,
        body: {
          currentPassword: user.password,
          newPassword: CHANGED_PASSWORD,
        },
      });

      expect(response.status).toBe(204);
      const thisRefreshed = await refresh(thisDevice.refreshToken);
      expect(thisRefreshed.status).toBe(200);
      const otherRefreshed = await refresh(otherDevice.refreshToken);
      expect(otherRefreshed.status).toBe(401);
      const withOldPassword = await login({
        email: user.email,
        password: user.password,
      });
      expect(withOldPassword.status).toBe(401);
      await signIn(user.email, CHANGED_PASSWORD);
    } finally {
      await deleteSeededUser(database, user.id);
    }
  });

  it('signs out every device when no refresh cookie is sent', async () => {
    const user = await seedUser(database);

    try {
      const device = await signIn(user.email, user.password);

      const response = await changePassword({
        accessToken: device.accessToken,
        body: {
          currentPassword: user.password,
          newPassword: CHANGED_PASSWORD,
        },
      });

      expect(response.status).toBe(204);
      const refreshed = await refresh(device.refreshToken);
      expect(refreshed.status).toBe(401);
    } finally {
      await deleteSeededUser(database, user.id);
    }
  });

  it('rejects a wrong current password and keeps the old one', async () => {
    const user = await seedUser(database);

    try {
      const device = await signIn(user.email, user.password);

      const response = await changePassword({
        ...device,
        body: { currentPassword: 'wrong-guess', newPassword: CHANGED_PASSWORD },
      });

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({
        code: 'INVALID_CURRENT_PASSWORD',
      });
      await signIn(user.email, user.password);
    } finally {
      await deleteSeededUser(database, user.id);
    }
  });

  it('rejects an unchanged password', async () => {
    // Long enough for the new-password rules, so the use case sees it.
    const user = await seedUser(database, { password: 'current-secret' });

    try {
      const device = await signIn(user.email, user.password);

      const response = await changePassword({
        ...device,
        body: { currentPassword: user.password, newPassword: user.password },
      });

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({ code: 'PASSWORD_UNCHANGED' });
    } finally {
      await deleteSeededUser(database, user.id);
    }
  });

  it('rejects a request without an access token', async () => {
    const response = await changePassword({
      body: { currentPassword: 'anything', newPassword: CHANGED_PASSWORD },
    });

    expect(response.status).toBe(401);
  });

  // Five attempts per user in 15 minutes, like login per email.
  it('limits guesses of the current password per user', async () => {
    const user = await seedUser(database);

    try {
      const device = await signIn(user.email, user.password);
      const guess = () =>
        changePassword({
          ...device,
          body: {
            currentPassword: 'wrong-guess',
            newPassword: CHANGED_PASSWORD,
          },
        });

      for (let attempt = 0; attempt < 5; attempt += 1) {
        const rejected = await guess();
        expect(rejected.status).toBe(400);
      }
      const limited = await guess();
      expect(limited.status).toBe(429);
    } finally {
      await deleteSeededUser(database, user.id);
    }
  });
});

function expectAccessToken(body: unknown): string {
  expect(body).toEqual({ accessToken: expect.any(String) });

  const { accessToken } = body as { accessToken: string };
  expect(accessToken.split('.')).toHaveLength(3);
  return accessToken;
}

function expectInvalidCredentials(response: AuthHttpResponse): void {
  expect(response.status).toBe(401);
  expect(response.body).toEqual({
    statusCode: 401,
    code: 'INVALID_CREDENTIALS',
    message: 'Invalid credentials',
  });
  expect(response.refreshCookieHeader).toBeUndefined();
}

function expectUnauthorized(response: AuthHttpResponse): void {
  expect(response.status).toBe(401);
  expect(response.body).toEqual({
    message: 'Unauthorized',
    statusCode: 401,
  });
}

// These attributes are what a browser enforces. secure stays off outside production.
const REFRESH_COOKIE = {
  key: 'refreshToken',
  httpOnly: true,
  secure: false,
  path: '/api/auth',
  sameSite: 'lax',
};

function expectRefreshCookie(header: string | undefined): void {
  const cookie = parseRefreshCookie(header);

  expect(cookie).toMatchObject(REFRESH_COOKIE);
  expect(cookie.value).toEqual(expect.any(String));
  expect(cookie.value).not.toBe('');
  expect(cookie.maxAge).toBeGreaterThan(0);
}

function expectClearedRefreshCookie(header: string | undefined): void {
  const cookie = parseRefreshCookie(header);

  expect(cookie).toMatchObject({ ...REFRESH_COOKIE, value: '' });
  expect(cookie.maxAge).toBeNull();
  expect(cookie.expires).toBeInstanceOf(Date);
  if (!(cookie.expires instanceof Date)) return;

  expect(cookie.expires.getTime()).toBeLessThan(Date.now());
}

function parseRefreshCookie(header: string | undefined): Cookie {
  const cookie = header ? Cookie.parse(header) : undefined;
  expect(cookie).toBeInstanceOf(Cookie);

  return cookie as Cookie;
}
