import { randomUUID } from 'node:crypto';
import { expect, test as base, type Page } from '@playwright/test';
import {
  databaseNames,
  deleteSeededUser,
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

function credentials(page: Page) {
  return {
    email: page.locator('input[name="email"]'),
    password: page.locator('input[name="password"]'),
    submit: page.getByTestId('login-submit'),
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

  await expect(page.getByText('Home', { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});
