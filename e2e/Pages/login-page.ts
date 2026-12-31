import { expect, test, type Page } from '@playwright/test';
import { demoText, loginText } from '../helpers/expected-text';
import { OverviewPage } from './overview-page';

export class LoginPage {
  /** Binds the login page object to the current Playwright tab. */
  constructor(private readonly page: Page) {}

  /** Locates the email input by its visible label. */
  private get emailInput() {
    return this.page.getByLabel(loginText.email, { exact: true });
  }

  /** Locates the password input by its visible label. */
  private get passwordInput() {
    return this.page.getByLabel(loginText.password, { exact: true });
  }

  /** Locates the button that submits the login form. */
  private get signInButton() {
    return this.page.getByRole('button', { name: loginText.signIn, exact: true });
  }

  /** Locates the password visibility toggle in either state. */
  private get passwordVisibilityButton() {
    return this.page.getByRole('button', { name: loginText.showPassword, exact: true })
      .or(this.page.getByRole('button', { name: loginText.hidePassword, exact: true }));
  }

  /** Locates the alert used to verify a rejected sign-in. */
  private get errorMessage() {
    return this.page.getByRole('alert');
  }

  /** Locates the exact message displayed for an empty password. */
  private get missingPasswordError() {
    return this.page.getByText(loginText.missingPassword, { exact: true });
  }

  /** Opens the configured login URL and verifies that the login page is visible. */
  async open() {
    await test.step('Open the login page', async () => {
      await this.page.goto('/');
      await this.assertInPage();
    });
  }

  /** Confirms the login page is visible using its unique heading ID. */
  async assertInPage() {
    await test.step('Verify the login page is open', async () => {
      await expect(this.page.locator('#login-heading')).toBeVisible();
    });
  }

  /** Opens the Demo confirmation dialog and verifies that it is visible. */
  async clickTryDemo() {
    await test.step('Click Try Demo and verify the Demo confirmation dialog opens', async () => {
      await this.page.getByRole('button', { name: loginText.tryDemo, exact: true }).click();
      await expect(this.demoConfirmationDialog).toBeVisible();
    });
  }

  /** Confirms that the visitor wants to enter Demo. */
  async clickContinueToDemo() {
    await test.step('Click Continue to Demo', async () => {
      await this.demoConfirmationDialog.getByRole('button', {
        name: demoText.continueButton,
        exact: true,
      }).click();
    });
  }

  /** Locates the Demo entry confirmation by its title. */
  private get demoConfirmationDialog() {
    return this.page.getByRole('dialog', { name: demoText.confirmationTitle, exact: true });
  }

  /** Submits the login form and, when success is expected, verifies that Overview opens. */
  async clickSignIn(toSuccess: boolean) {
    const stepTitle = toSuccess ? 'Click Sign In and verify Overview opens' : 'Click Sign In';
    await test.step(stepTitle, async () => {
      await this.signInButton.click();
      if (toSuccess) {
        await new OverviewPage(this.page).assertInPage();
      }
    });
  }

  /** Checks that the required email field receives focus, its error is visible, and the login form stays open. */
  async validateMissingEmail() {
    await test.step('Verify Email is required and focused, the error is visible, and the login form remains open', async () => {
      await expect.soft(this.emailInput).toBeFocused();
      await expect.soft(this.emailInput).toHaveAttribute('required', '');
      const message = loginText.missingEmail;
      await expect.soft(this.page.getByText(message, { exact: true })).toBeVisible();
      await expect(this.signInButton).toBeVisible();
      await expect(new OverviewPage(this.page).heading).toBeHidden();
    });
  }

  /** Checks that the missing-password message is visible after submitting both fields empty. */
  async validateMissingPasswordError() {
    await test.step('Verify the missing-password error is visible after submitting the empty form', async () => {
      await expect.soft(this.missingPasswordError).toBeVisible();
    });
  }

  /** Fills the email field and verifies that it contains the supplied address. */
  async enterEmail(email: string) {
    await test.step('Enter an email address and verify the field contains it', async () => {
      await this.emailInput.fill(email);
      await expect(this.emailInput).toHaveValue(email);
    });
  }

  /** Checks that the required password field receives focus, its error is visible, and the login form stays open. */
  async validateMissingPassword() {
    await test.step('Verify Password is required and focused, the error is visible, and the login form remains open', async () => {
      await expect.soft(this.passwordInput).toBeFocused();
      await expect.soft(this.passwordInput).toHaveAttribute('required', '');
      await expect.soft(this.missingPasswordError).toBeVisible();
      await expect(this.signInButton).toBeVisible();
      await expect(new OverviewPage(this.page).heading).toBeHidden();
    });
  }

  /** Fills the field with a synthetic password and verifies its exact value and masked input type. */
  async enterSyntheticPassword(password: string) {
    await test.step('Enter the synthetic password and verify the field retains it masked', async () => {
      await this.passwordInput.fill(password);
      await expect(this.passwordInput).toHaveValue(password);
      await expect(this.passwordInput).toHaveAttribute('type', 'password');
    });
  }

  /** Reveals the synthetic password and checks that the value remains unchanged. */
  async clickShowPassword(password: string) {
    await test.step('Show the password and verify the entered value is unchanged and unmasked', async () => {
      await this.passwordVisibilityButton.click();
      await expect(this.passwordInput).toHaveAttribute('type', 'text');
      await expect(this.passwordInput).toHaveValue(password);
    });
  }

  /** Masks the synthetic password again and checks that the value remains unchanged. */
  async clickHidePassword(password: string) {
    await test.step('Hide the password and verify the entered value is unchanged and masked', async () => {
      await this.passwordVisibilityButton.click();
      await expect(this.passwordInput).toHaveAttribute('type', 'password');
      await expect(this.passwordInput).toHaveValue(password);
    });
  }

  /** Checks the rejection message, retained email, cleared password, and continued display of the login form. */
  async validateInvalidCredentials(email: string) {
    await test.step('Verify the invalid credentials error is visible, the email is retained, the password is cleared, and the login form remains open', async () => {
      await expect.soft(this.errorMessage).toHaveText(loginText.invalidCredentials);
      await expect.soft(this.errorMessage).toBeVisible();
      await expect.soft(this.emailInput).toHaveValue(email);
      await expect.soft(this.passwordInput).toHaveValue('');
      await expect(this.signInButton).toBeVisible();
      await expect(new OverviewPage(this.page).heading).toBeHidden();
    });
  }

  /** Fills the password field and verifies that it is populated and masked. */
  async enterPassword(password: string) {
    await test.step('Enter the password and verify the field is populated and masked', async () => {
      await this.passwordInput.fill(password);
      await expect(this.passwordInput).not.toHaveValue('');
      await expect(this.passwordInput).toHaveAttribute('type', 'password');
    });
  }

  /** Reloads the tab and verifies that the user remains signed out. */
  async reloadAfterSignOut() {
    await test.step('Reload after sign-out and verify Sign In is visible and enabled and Overview stays closed', async () => {
      await this.page.reload();
      await this.expectSignedOut();
    });
  }

  /** Checks for the login page and an enabled Sign In button while Overview is hidden. */
  async expectSignedOut() {
    await this.assertInPage();
    await expect(this.signInButton).toBeVisible();
    await expect(this.signInButton).toBeEnabled();
    await expect(new OverviewPage(this.page).heading).toBeHidden();
  }
}
