import { expect } from '@playwright/test';
import { signedInTest as test } from './fixtures';

// fullyParallel would spread these tests over several workers, and each
// worker logs in once. In order on one worker, the file costs one login.
test.describe.configure({ mode: 'default' });

test('keeps the user signed in after a reload', async ({
  page,
  signedInUser,
}) => {
  const userMenu = page.getByTestId('user-menu-trigger');
  await expect(userMenu).toContainText(
    `${signedInUser.firstName} ${signedInUser.lastName}`,
  );

  // The access token lives in memory, so the reload has to restore the
  // session from the refresh cookie.
  await page.reload();

  await expect(userMenu).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

test('sends a signed-in user away from the login page', async ({ page }) => {
  await page.goto('/login');

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId('user-menu-trigger')).toBeVisible();
});

test('moves between private pages from the navigation', async ({ page }) => {
  await page.getByTestId('nav-patients').click();

  await expect(page).toHaveURL(/\/patients$/);
  await expect(page.getByTestId('nav-patients')).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page.getByTestId('nav-dashboard')).not.toHaveAttribute(
    'aria-current',
  );
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('opens the navigation drawer and closes it after a link', async ({
    page,
  }) => {
    // The drawer is closed until the burger opens it.
    await expect(page.getByTestId('nav-calendar')).toBeHidden();

    await page.getByTestId('nav-open').click();
    await page.getByTestId('nav-calendar').click();

    await expect(page).toHaveURL(/\/calendar$/);
    await expect(page.getByTestId('nav-calendar')).toBeHidden();
    await expect(page.getByTestId('user-menu-trigger')).toBeVisible();
  });
});
