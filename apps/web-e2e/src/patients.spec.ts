import { randomBytes } from 'node:crypto';
import { expect } from '@playwright/test';
import { signedInTest as test } from './fixtures';

test('creates, edits, finds and deletes a patient', async ({ page }) => {
  // Unique per run, so the search finds only this patient.
  const tag = randomBytes(4).toString('hex');
  const lastName = `Patient${tag}`;
  const input = (testId: string) => page.getByTestId(testId).locator('input');
  const rows = page.getByTestId('patients-table').locator('tbody tr');

  await page.getByTestId('nav-patients').click();
  await expect(page).toHaveURL(/\/patients$/);

  await page.getByTestId('patients-add').click();
  await expect(page).toHaveURL(/\/patients\/new$/);
  await input('patient-last-name').fill(lastName);
  await input('patient-first-name').fill('Ada');
  // The picker's field is day/month/year sections in the locale's order
  // (MM/DD/YYYY for English); typing digits fills them in turn.
  const birth = page.getByTestId('patient-date-of-birth');
  await birth.getByRole('spinbutton').first().click();
  await page.keyboard.type('05171990');
  await input('patient-phone').fill('+380 44 123 4567');
  await page.getByTestId('patient-submit').click();

  await expect(page).toHaveURL(/\/patients\/[^/]+\/general$/);
  await expect(page.getByTestId('patient-title')).toContainText(lastName);
  await expect(birth.locator('input')).toHaveValue('05/17/1990');

  // A blanked detail is cleared on the server, not kept.
  await input('patient-phone').fill('');
  const saved = page.waitForResponse(
    (response) =>
      response.request().method() === 'PATCH' &&
      response.url().includes('/api/patients/'),
  );
  await page.getByTestId('patient-submit').click();
  expect((await saved).ok()).toBe(true);
  await page.reload();
  await expect(input('patient-first-name')).toHaveValue('Ada');
  await expect(input('patient-phone')).toHaveValue('');

  await page.getByTestId('patient-back').click();
  await expect(page).toHaveURL(/\/patients(\?.*)?$/);
  await input('patients-search').fill(lastName);
  await input('patients-search').press('Enter');
  const row = rows.filter({ hasText: lastName });
  await expect(row).toHaveCount(1);

  await row.getByTestId('patient-delete').click();
  await page.getByTestId('confirm-dialog-agree').click();
  await expect(page.getByTestId('list-result-empty')).toBeVisible();
});
