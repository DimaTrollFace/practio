import { expect } from '@playwright/test';
import { signedInTest as test } from './fixtures';

// A doctor reads employees but may not write them or see permissions.
test.use({ sessionRole: 'doctor' });
// One worker in order, so the file costs one login (see session.spec.ts).
test.describe.configure({ mode: 'default' });

test('hides the permissions page and refuses it by URL', async ({ page }) => {
  await expect(page.getByTestId('nav-permissions')).toHaveCount(0);

  await page.goto('/permissions');

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId('user-menu-trigger')).toBeVisible();
});

test('hides Add employee and refuses the new employee page by URL', async ({
  page,
}) => {
  await page.goto('/employees');
  await expect(page.getByTestId('employees-table')).toBeVisible();
  await expect(page.getByTestId('employees-add')).toHaveCount(0);

  await page.goto('/employees/new');

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId('user-menu-trigger')).toBeVisible();
});
