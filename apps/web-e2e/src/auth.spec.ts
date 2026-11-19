import { randomUUID } from 'node:crypto';
import { expect, type Page } from '@playwright/test';
import { seedPasswordResetToken } from '@practio/testing-db';
import { database, test } from './fixtures';

const NEW_PASSWORD = 'new-secret';

function credentials(page: Page) {
  return {
    email: page.getByTestId('login-email').locator('input'),
    password: page.getByTestId('login-password').locator('input'),
    submit: page.getByTestId('login-submit'),
  };
}

function resetPasswordForm(page: Page) {
  return {
    password: page.getByTestId('reset-password-password').locator('input'),
    confirmPassword: page
      .getByTestId('reset-password-confirm')
      .locator('input'),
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

  await page.getByTestId('login-forgot-password').click();

  await expect(page).toHaveURL(/\/forgot-password$/);
  await expect(page.getByTestId('forgot-password-sent')).toHaveCount(0);
  await page
    .getByTestId('forgot-password-email')
    .locator('input')
    .fill(seededUser.email);
  await submit.click();

  await expect(page.getByTestId('forgot-password-sent')).toBeVisible();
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

test('keeps the reset form when the passwords differ', async ({ page }) => {
  await page.goto('/reset-password?token=any-token');
  const form = resetPasswordForm(page);

  await form.password.fill(NEW_PASSWORD);
  await form.confirmPassword.fill(`${NEW_PASSWORD}-other`);
  await form.submit.click();

  await expect(form.confirmPassword).toHaveAttribute('aria-invalid', 'true');
  await expect(page).toHaveURL(/\/reset-password/);
});

test('reports a reset link that is not valid and stays', async ({ page }) => {
  await page.goto('/reset-password?token=not-a-reset-token');
  const form = resetPasswordForm(page);

  await form.password.fill(NEW_PASSWORD);
  await form.confirmPassword.fill(NEW_PASSWORD);
  await form.submit.click();

  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL(/\/reset-password/);
});
