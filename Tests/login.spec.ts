import { test } from '@playwright/test';
import { LoginPage } from '../Pages/login-page';
import { OverviewPage } from '../Pages/overview-page';
import { loginTestOptions, missingLoginParameters, ownerCredentials } from '../support/login-test';

test.use(loginTestOptions);

test('LOGIN-001: sign in and sign out as the test owner', async ({ page }) => {
  test.skip(
    !ownerCredentials,
    `Missing environment variables: ${missingLoginParameters.join(', ')}.`,
  );
  const { email, password } = ownerCredentials!;

  const login = new LoginPage(page);
  const overview = new OverviewPage(page);
  const invalidEmail = 'qa-user@example.test';
  const invalidPassword = 'synthetic-invalid-password';

  await login.open();
  await login.clickSignIn(false);
  await login.validateMissingEmail();
  await login.validateMissingPasswordError();
  await login.enterEmail(invalidEmail);
  await login.clickSignIn(false);
  await login.validateMissingPassword();
  await login.enterSyntheticPassword(invalidPassword);
  await login.clickShowPassword(invalidPassword);
  await login.clickHidePassword(invalidPassword);
  await login.clickSignIn(false);
  await login.validateInvalidCredentials(invalidEmail);
  await login.enterEmail(email);
  await login.enterPassword(password);
  await login.clickSignIn(true);
  await overview.reloadWhileSignedIn();
  await overview.clickSignOutButton(login);
  await login.reloadAfterSignOut();
});

test('LOGIN-002: enter Demo from the login page', async ({ page }) => {
  const login = new LoginPage(page);
  const overview = new OverviewPage(page);

  await login.open();
  await login.clickTryDemo();
  await login.clickContinueToDemo();
  await overview.assertInDemoWorkspace();
});
