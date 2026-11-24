import {
  test as base,
  type APIRequestContext,
  type BrowserContext,
  type Page,
  type PlaywrightWorkerArgs,
} from '@playwright/test';
import {
  databaseNames,
  deleteSeededUser,
  seedUser,
  type SeededUser,
} from '@practio/testing-db';

export const database = databaseNames.e2e;

type StorageState = Awaited<ReturnType<BrowserContext['storageState']>>;

type WorkerSession = {
  user: SeededUser;
  // The latest refresh cookie. Replaced after every test, see `signedInTest`.
  state: StorageState;
};

// Logs in through the API, not the form, and returns the refresh cookie.
async function logIn(
  playwright: PlaywrightWorkerArgs['playwright'],
  baseURL: string | undefined,
  user: SeededUser,
): Promise<StorageState> {
  const request: APIRequestContext = await playwright.request.newContext({
    baseURL,
  });

  try {
    const response = await request.post('/api/auth/login', {
      data: { email: user.email, password: user.password },
    });
    if (!response.ok()) {
      throw new Error(`E2E login failed with status ${response.status()}`);
    }

    return await request.storageState();
  } finally {
    await request.dispose();
  }
}

// Waits until the app has decided: private layout or login page.
async function isSignedIn(page: Page): Promise<boolean> {
  const userMenu = page.getByTestId('user-menu-trigger');
  await userMenu.or(page.getByTestId('login-submit')).waitFor();

  return userMenu.isVisible();
}

/** A fresh seeded user per test. Use it for tests that log out or change the password. */
export const test = base.extend<{ seededUser: SeededUser }>({
  seededUser: async (
    // eslint-disable-next-line no-empty-pattern
    {},
    use,
  ) => {
    const user = await seedUser(database);
    await use(user);
    await deleteSeededUser(database, user.id);
  },
});

/**
 * Starts each test signed in, on `/`.
 *
 * One login per worker: the API throttles logins (5 per email per 15 min).
 * The API rotates the refresh cookie on every refresh and revokes the session
 * when an old one comes back, so each test saves the cookie it ended with for
 * the next one. If the session is gone anyway (an earlier test broke it), the
 * fixture logs in again once.
 *
 * Never log out or change the password here: that ends the shared session.
 * Use `test` with `seededUser` for those.
 */
export const signedInTest = test.extend<
  { signedInUser: SeededUser },
  {
    /** The signed-in user's role. A file sets it with `test.use({ sessionRole })`. */
    sessionRole: string;
    workerSession: WorkerSession;
  }
>({
  sessionRole: ['receptionist', { scope: 'worker', option: true }],

  workerSession: [
    async ({ playwright, sessionRole }, use, workerInfo) => {
      const user = await seedUser(database, { role: sessionRole });
      const state = await logIn(
        playwright,
        workerInfo.project.use.baseURL,
        user,
      );

      await use({ user, state });
      await deleteSeededUser(database, user.id);
    },
    { scope: 'worker' },
  ],

  storageState: async ({ workerSession }, use) => {
    await use(workerSession.state);
  },

  page: async ({ page, context, workerSession, playwright, baseURL }, use) => {
    await page.goto('/');

    const isSessionValid = await isSignedIn(page);
    if (!isSessionValid) {
      workerSession.state = await logIn(
        playwright,
        baseURL,
        workerSession.user,
      );
      await context.clearCookies();
      await context.addCookies(workerSession.state.cookies);
      await page.goto('/');

      const isSessionRestored = await isSignedIn(page);
      if (!isSessionRestored) {
        throw new Error('E2E session could not be restored after a new login');
      }
    }

    await use(page);

    workerSession.state = await context.storageState();
  },

  signedInUser: async ({ workerSession }, use) => {
    await use(workerSession.user);
  },
});
