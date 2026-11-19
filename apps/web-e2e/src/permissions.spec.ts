import { expect } from '@playwright/test';
import { signedInTest as test } from './fixtures';

test.use({ sessionRole: 'admin' });

test('shows what each role is granted', async ({ page }) => {
  await page.getByTestId('nav-permissions').click();

  await expect(page).toHaveURL(/\/permissions$/);
  await expect(page.getByTestId('permissions-matrix')).toBeVisible();
  await expect(
    page.getByTestId('permission-admin-employees:write'),
  ).toHaveAttribute('data-granted', 'true');
  await expect(
    page.getByTestId('permission-doctor-employees:write'),
  ).toHaveAttribute('data-granted', 'false');
});
