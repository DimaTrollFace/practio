import { randomBytes } from 'node:crypto';
import { expect } from '@playwright/test';
import { signedInTest as test } from './fixtures';

// A doctor: everyone edits their own name, only an admin their role.
test.use({ sessionRole: 'doctor' });
// One worker in order, so the file costs one login (see session.spec.ts).
test.describe.configure({ mode: 'default' });

test('edits their own name from the account menu, but not their role', async ({
  page,
  signedInUser,
}) => {
  const tag = `p${randomBytes(4).toString('hex')}`;
  const firstName = page.getByTestId('profile-first-name').locator('input');

  await page.getByTestId('user-menu-trigger').click();
  await page.getByTestId('user-menu-profile').click();

  await expect(page).toHaveURL(/\/profile\/general$/);
  await expect(firstName).toHaveValue(signedInUser.firstName);
  await expect(
    page.getByTestId('profile-role').locator('input'),
  ).toBeDisabled();

  await firstName.fill(`Ada${tag}`);
  await page.getByTestId('profile-submit').click();

  // The header reads the signed-in user, so it shows the saved name.
  await expect(page.getByTestId('user-menu-trigger')).toContainText(
    `Ada${tag} ${signedInUser.lastName}`,
  );
  await page.reload();
  await expect(firstName).toHaveValue(`Ada${tag}`);
});
