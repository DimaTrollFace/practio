import { randomBytes } from 'node:crypto';
import { expect, type Page } from '@playwright/test';
import { deleteSeededUser, seedUser } from '@practio/testing-db';
import { database, signedInTest as test } from './fixtures';

// Only an admin may create, edit and delete employees.
test.use({ sessionRole: 'admin' });
// One worker in order, so the file costs one login (see session.spec.ts).
test.describe.configure({ mode: 'default' });

// Users the app or a test created; removed after each test. Deleting one
// the app already deleted is a no-op.
const createdIds: string[] = [];

test.afterEach(async () => {
  for (const id of createdIds.splice(0)) await deleteSeededUser(database, id);
});

function form(page: Page) {
  const field = (testId: string) => page.getByTestId(testId).locator('input');
  return {
    firstName: field('employee-first-name'),
    lastName: field('employee-last-name'),
    email: field('employee-email'),
    submit: page.getByTestId('employee-submit'),
  };
}

test('creates an employee, edits it and finds the change in the list', async ({
  page,
}) => {
  const tag = `p${randomBytes(4).toString('hex')}`;

  await page.getByTestId('nav-employees').click();
  await page.getByTestId('employees-add').click();
  await expect(page).toHaveURL(/\/employees\/new$/);

  const fields = form(page);
  await fields.firstName.fill('Grace');
  await fields.lastName.fill(`Hopper${tag}`);
  await fields.email.fill(`grace.${tag}@example.com`);
  await fields.submit.click();

  // The new page is replaced by the employee's General tab.
  await expect(page).toHaveURL(/\/employees\/[0-9a-f-]{36}\/general$/);
  const id = new URL(page.url()).pathname.split('/')[2];
  createdIds.push(id);
  await expect(page.getByTestId('employee-title')).toHaveText(
    `Grace Hopper${tag}`,
  );
  await expect(page.getByTestId('employee-tab-schedules')).toBeEnabled();

  await fields.lastName.fill(`King${tag}`);
  await fields.submit.click();
  await expect(page.getByTestId('employee-title')).toHaveText(
    `Grace King${tag}`,
  );

  // Saved, so Back leaves without asking, straight to the list.
  await page.getByTestId('employee-back').click();
  await expect(page).toHaveURL(/\/employees$/);
  await expect(page.getByTestId('unsaved-changes-dialog')).toHaveCount(0);

  const search = page.getByTestId('employees-search').locator('input');
  await search.fill(tag);
  await search.press('Enter');
  const rows = page.getByTestId('employees-table').locator('tbody tr');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText(`King${tag}`);
});

test('deletes an employee from the list after confirming', async ({ page }) => {
  const tag = `p${randomBytes(4).toString('hex')}`;
  const user = await seedUser(database, {
    email: `delete.${tag}@example.com`,
    lastName: `Lovelace${tag}`,
  });
  createdIds.push(user.id);

  await page.getByTestId('nav-employees').click();
  const search = page.getByTestId('employees-search').locator('input');
  await search.fill(tag);
  await search.press('Enter');
  const rows = page.getByTestId('employees-table').locator('tbody tr');
  await expect(rows).toHaveCount(1);

  // Declining keeps the employee.
  await rows.first().getByTestId('employee-delete').click();
  await page.getByTestId('confirm-dialog-decline').click();
  await expect(page.getByTestId('confirm-dialog')).toHaveCount(0);
  await expect(rows).toHaveCount(1);

  await rows.first().getByTestId('employee-delete').click();
  await page.getByTestId('confirm-dialog-agree').click();

  await expect(page.getByTestId('confirm-dialog')).toHaveCount(0);
  await expect(page.getByTestId('list-result-empty')).toBeVisible();
});
