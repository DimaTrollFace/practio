import { expect, type Page } from '@playwright/test';
import { test } from './fixtures';

// A fresh user per test (`seededUser`): changing the password signs out the
// user's other sessions, which would break a shared one.

const NEW_PASSWORD = 'changed-secret';

async function signIn(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByTestId('login-email').locator('input').fill(email);
  await page.getByTestId('login-password').locator('input').fill(password);
  await page.getByTestId('login-submit').click();
  await expect(page.getByTestId('user-menu-trigger')).toBeVisible();
}

function passwordForm(page: Page) {
  const field = (testId: string) => page.getByTestId(testId).locator('input');
  return {
    current: field('profile-current-password'),
    next: field('profile-new-password'),
    repeat: field('profile-confirm-password'),
    submit: page.getByTestId('profile-password-submit'),
  };
}

test('changes the password and signs out the other session', async ({
  page,
  browser,
  baseURL,
  seededUser,
}) => {
  // Two sign-ins in two browser contexts, a password change and two reloads:
  // Firefox under a parallel run takes close to the default 30 s.
  test.slow();
  const otherContext = await browser.newContext({ baseURL });
  const otherPage = await otherContext.newPage();

  try {
    await signIn(otherPage, seededUser.email, seededUser.password);
    await signIn(page, seededUser.email, seededUser.password);

    await page.goto('/profile/security');
    const form = passwordForm(page);
    await form.current.fill(seededUser.password);
    await form.next.fill(NEW_PASSWORD);
    await form.repeat.fill(NEW_PASSWORD);
    await form.submit.click();

    // Saved: the form clears.
    await expect(form.current).toHaveValue('');

    // A reload restores the session from the refresh cookie. This session's
    // cookie was kept; the other one's was revoked.
    await page.reload();
    await expect(page.getByTestId('user-menu-trigger')).toBeVisible();
    await otherPage.reload();
    await expect(otherPage).toHaveURL(/\/login$/);

    await signIn(otherPage, seededUser.email, NEW_PASSWORD);
  } finally {
    await otherContext.close();
  }
});

test('keeps the password when the current one is wrong', async ({
  page,
  seededUser,
}) => {
  await signIn(page, seededUser.email, seededUser.password);
  await page.goto('/profile/security');
  const form = passwordForm(page);

  await form.current.fill('wrong-guess');
  await form.next.fill(NEW_PASSWORD);
  await form.repeat.fill(NEW_PASSWORD);
  await form.submit.click();

  await expect(form.current).toHaveAttribute('aria-invalid', 'true');
  await expect(form.next).toHaveValue(NEW_PASSWORD);
});
