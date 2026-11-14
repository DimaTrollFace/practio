import { randomUUID } from 'node:crypto';
import { expect, test as base, type Page } from '@playwright/test';
import {
  databaseNames,
  deleteSeededUser,
  seedPasswordResetToken,
  seedUser,
  type SeededUser,
} from '@practio/testing-db';

const database = databaseNames.e2e;

const test = base.extend<{ seededUser: SeededUser }>({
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

const NEW_PASSWORD = 'new-secret';

function credentials(page: Page) {
  return {
    email: page.locator('input[name="email"]'),
    password: page.locator('input[name="password"]'),
    submit: page.getByTestId('login-submit'),
  };
}

function resetPasswordForm(page: Page) {
  return {
    password: page.locator('input[name="password"]'),
    confirmPassword: page.locator('input[name="confirmPassword"]'),
    submit: page.getByTestId('reset-password-submit'),
  };
}

test('sends a logged-out visitor to the login page', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('shows a validation message for an invalid email', async ({ page }) => {
  await page.goto('/login');
  const form = credentials(page);

  await form.email.fill('not-an-email');
  await form.password.fill('secret');
  await form.submit.click();

  await expect(form.email).toHaveAttribute('aria-invalid', 'true');
  await expect(page).toHaveURL(/\/login$/);
});

test('shows an error for unknown credentials', async ({ page }) => {
  await page.goto('/login');
  const form = credentials(page);

  await form.email.fill(`missing-${randomUUID()}@example.com`);
  await form.password.fill('wrong-password');
  await form.submit.click();

  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test('signs in a known user and shows home', async ({ page, seededUser }) => {
  await page.goto('/login');
  const form = credentials(page);

  await form.email.fill(seededUser.email);
  await form.password.fill(seededUser.password);
  await form.submit.click();

  // Home has no page content yet. The private layout and its active
  // Dashboard link show the user reached it.
  await expect(page.getByTestId('user-menu-trigger')).toBeVisible();
  await expect(page.getByTestId('nav-dashboard')).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page).toHaveURL(/\/$/);
});

test('shows the user name and logs out from the account menu', async ({
  page,
  seededUser,
}) => {
  await page.goto('/login');
  const form = credentials(page);

  await form.email.fill(seededUser.email);
  await form.password.fill(seededUser.password);
  await form.submit.click();

  const accountMenu = page.getByTestId('user-menu-trigger');
  await expect(accountMenu).toContainText(
    `${seededUser.firstName} ${seededUser.lastName}`,
  );

  await accountMenu.click();
  await page.getByTestId('user-menu-logout').click();

  await expect(page).toHaveURL(/\/login$/);

  // The refresh cookie is gone, so a reload cannot restore the session.
  await page.reload();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
});

test('sends a reset link for a known email', async ({ page, seededUser }) => {
  await page.goto('/login');
  const submit = page.getByTestId('forgot-password-submit');

  await page.getByRole('link').click();

  await expect(page).toHaveURL(/\/forgot-password$/);
  const sendLabel = (await submit.innerText()).trim();
  await page.locator('input[name="email"]').fill(seededUser.email);
  await submit.click();

  // The confirmation sits in the form. An error toast does not.
  await expect(page.locator('form').getByRole('alert')).toBeVisible();
  await expect(submit).not.toHaveText(sendLabel);
  await expect(page).toHaveURL(/\/forgot-password$/);
});

test('sets a new password from the reset link and signs in', async ({
  page,
  seededUser,
}) => {
  const reset = await seedPasswordResetToken(database, seededUser.id);

  await page.goto(
    `/reset-password?token=${encodeURIComponent(reset.rawToken)}`,
  );
  const form = resetPasswordForm(page);

  await form.password.fill(NEW_PASSWORD);
  await form.confirmPassword.fill(NEW_PASSWORD);
  await form.submit.click();

  await expect(page).toHaveURL(/\/login$/);

  const login = credentials(page);
  await login.email.fill(seededUser.email);
  await login.password.fill(NEW_PASSWORD);
  await login.submit.click();

  // Home has no page content yet. The private layout and its active
  // Dashboard link show the user reached it.
  await expect(page.getByTestId('user-menu-trigger')).toBeVisible();
  await expect(page.getByTestId('nav-dashboard')).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page).toHaveURL(/\/$/);
});
