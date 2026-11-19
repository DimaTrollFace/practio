import { randomBytes } from 'node:crypto';
import { expect, type Page } from '@playwright/test';
import {
  deleteSeededUser,
  seedUser,
  type SeededUser,
} from '@practio/testing-db';
import { database, signedInTest as test } from './fixtures';

// One worker in order, so the file costs one login (see session.spec.ts).
test.describe.configure({ mode: 'default' });

// Eleven users share this last-name tag: one more than the default page size.
const tag = `e${randomBytes(4).toString('hex')}`;
const TAGGED_COUNT = 11;
const tagged: SeededUser[] = [];

test.beforeAll(async () => {
  for (let index = 0; index < TAGGED_COUNT; index += 1) {
    tagged.push(
      await seedUser(database, {
        firstName: `Member${String(index).padStart(2, '0')}`,
        lastName: `Team${tag}`,
      }),
    );
  }
});

test.afterAll(async () => {
  for (const user of tagged) {
    await deleteSeededUser(database, user.id);
  }
});

function employees(page: Page) {
  const table = page.getByTestId('employees-table');
  return {
    search: page.getByTestId('employees-search').locator('input'),
    rows: table.locator('tbody tr'),
    header: (column: string) =>
      table.locator(`thead th[data-column="${column}"]`),
    page: (number: number) =>
      page
        .getByTestId('pagination-pages')
        .getByRole('button')
        .filter({ hasText: new RegExp(`^${number}$`) }),
  };
}

test('finds an employee by email and keeps the search after a reload', async ({
  page,
  signedInUser,
}) => {
  await page.getByTestId('nav-employees').click();
  await expect(page).toHaveURL(/\/employees/);
  const list = employees(page);

  await list.search.fill(signedInUser.email);
  await list.search.press('Enter');

  await expect(list.rows).toHaveCount(1);
  await expect(list.rows.first()).toContainText(signedInUser.email);
  await expect(page).toHaveURL(/[?&]search=/);

  await page.reload();

  await expect(list.search).toHaveValue(signedInUser.email);
  await expect(list.rows).toHaveCount(1);
});

test('sorts by a column and pages through the result', async ({ page }) => {
  await page.goto(`/employees?search=${tag}`);
  const list = employees(page);
  await expect(list.rows).toHaveCount(10);

  // Name column: the first click sorts ascending, the second descending.
  const sortByName = list.header('name').getByRole('button');
  await sortByName.click();
  await sortByName.click();

  await expect(page).toHaveURL(/[?&]oF=name/);
  await expect(page).toHaveURL(/[?&]oD=desc/);
  await expect(list.rows.first()).toContainText('Member10');

  await list.page(2).click();

  await expect(page).toHaveURL(/[?&]p=2/);
  await expect(list.rows).toHaveCount(1);
  await expect(list.rows.first()).toContainText('Member00');
});

test('keeps a receptionist out of the permissions page', async ({ page }) => {
  // The signed-in user is a receptionist, which lacks permissions:read.
  await expect(page.getByTestId('nav-permissions')).toHaveCount(0);

  await page.goto('/permissions');

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId('user-menu-trigger')).toBeVisible();
});
