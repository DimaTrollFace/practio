import { randomBytes } from 'node:crypto';
import { expect } from '@playwright/test';
import { signedInTest as test } from './fixtures';

// Genders are managed in settings, which only admins open.
test.use({ sessionRole: 'admin' });

test('adds, renames and deletes a gender', async ({ page }) => {
  // Unique per run, so reruns never collide on the title.
  const tag = randomBytes(4).toString('hex');
  const title = `Gender ${tag}`;
  const renamed = `Renamed ${tag}`;
  const rows = page.getByTestId('genders-table').locator('tbody tr');
  const dialog = page.getByTestId('gender-form-dialog');
  const titleInput = page.getByTestId('gender-title-input').locator('input');

  await page.getByTestId('nav-settings').click();
  await page.getByTestId('nav-genders').click();
  await expect(page).toHaveURL(/\/settings\/genders$/);

  await page.getByTestId('genders-add').click();
  await titleInput.fill(title);
  await page.getByTestId('gender-form-submit').click();
  await expect(dialog).toBeHidden();
  const row = rows.filter({ hasText: title });
  await expect(row).toHaveCount(1);

  await row.getByTestId('gender-edit').click();
  await expect(titleInput).toHaveValue(title);
  await titleInput.fill(renamed);
  await page.getByTestId('gender-form-submit').click();
  await expect(dialog).toBeHidden();
  const renamedRow = rows.filter({ hasText: renamed });
  await expect(renamedRow).toHaveCount(1);
  await expect(rows.filter({ hasText: title })).toHaveCount(0);

  await renamedRow.getByTestId('gender-delete').click();
  await page.getByTestId('confirm-dialog-agree').click();
  await expect(renamedRow).toHaveCount(0);
});
