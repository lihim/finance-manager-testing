import { test } from '@playwright/test';
import { LoginPage } from '../Pages/login-page';
import { OverviewPage } from '../Pages/overview-page';
import { BaseTest } from '../support/base-test';
import { loginTestOptions, missingLoginParameters, ownerCredentials } from '../support/login-test';

test.use(loginTestOptions);

class LoginTest extends BaseTest {
  async verifyOwnerSession(email: string, password: string) {
    const login = new LoginPage(this.page);
    const overview = new OverviewPage(this.page);
    const invalidEmail = 'qa-user@example.test';
    const invalidPassword = 'synthetic-invalid-password';

    await login.open();
    await login.assertInPage();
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
  }
}

test('LOGIN-001: sign in and sign out as the test owner', async ({ page }) => {
  test.skip(
    !ownerCredentials,
    `Missing environment variables: ${missingLoginParameters.join(', ')}.`,
  );
  const { email, password } = ownerCredentials!;
  await new LoginTest(page).verifyOwnerSession(email, password);
});
