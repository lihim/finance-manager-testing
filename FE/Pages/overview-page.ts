import { expect, test, type Page } from '@playwright/test';
import { demoText, loginText, overviewText } from '../helpers/expected-text';
import type { LoginPage } from './login-page';

export class OverviewPage {
  /** Binds the Overview page object to the current Playwright tab. */
  constructor(private readonly page: Page) {}

  /** Confirms Overview is visible using the unique Monthly Summary heading ID. */
  async assertInPage() {
    await test.step('Verify the Overview page is open', async () => {
      await expect(this.page.locator('#home-ledger-title')).toBeVisible();
    });
  }

  /** Verifies that Overview opened in Demo mode without an owner session. */
  async assertInDemoWorkspace() {
    await test.step('Verify Overview shows the Demo banner and has no owner Sign Out button', async () => {
      await this.assertInPage();
      await expect(this.page.getByRole('region', {
        name: demoText.workspaceBanner,
        exact: true,
      })).toBeVisible();
      await expect(this.signOutButton).toBeHidden();
    });
  }

  /** Locates the Monthly Overview heading. */
  get heading() {
    return this.page.getByRole('heading', { name: overviewText.heading });
  }

  /** Locates the control that ends the owner session. */
  private get signOutButton() {
    return this.page.getByRole('button', { name: loginText.signOut, exact: true });
  }

  /** Locates the dropdown for the selected month. */
  get monthPicker() {
    return this.page.getByRole('combobox');
  }

  /** Locates the numeric field for the selected year. */
  get yearInput() {
    return this.page.getByRole('spinbutton', { name: overviewText.year });
  }

  /** Locates the opening-balance note for the supplied display date. */
  openingBalanceDate(date: string) {
    return this.page.getByText(`${overviewText.openingBalanceDate} ${date}`);
  }

  /** Locates the exact formatted amount in the summary card with the supplied heading. */
  summaryAmount(heading: string, amount: string) {
    const summary = this.page.locator('.home-summary').filter({
      has: this.page.getByRole('heading', { name: heading, exact: true }),
    });
    return summary.getByText(amount, { exact: true });
  }

  /** Locates the Monthly Summary region containing the transactions table. */
  private get monthlySummary() {
    return this.page.getByRole('region', { name: overviewText.monthlySummary });
  }

  /** Locates the body rows of the transactions table. */
  get transactionRows() {
    return this.monthlySummary.locator('tbody tr');
  }

  /** Returns locators for the date, type, description, amount, and balance cells at a zero-based row index. */
  transactionRow(index: number) {
    const cells = this.transactionRows.nth(index).getByRole('cell');
    return {
      date: cells.nth(0),
      type: cells.nth(1),
      description: cells.nth(2),
      amount: cells.nth(3),
      balance: cells.nth(4),
    };
  }

  /** Locates the projected closing balance in the Monthly Summary footer. */
  get projectedClosingBalance() {
    const closingRow = this.monthlySummary.getByRole('row').filter({
      has: this.page.getByRole('rowheader', { name: overviewText.projectedClosingBalance }),
    });
    return closingRow.getByRole('cell').first();
  }

  /** Reloads the tab and verifies that Overview and Sign Out are visible. */
  async reloadWhileSignedIn() {
    await test.step('Reload and verify Overview stays open and Sign Out is visible', async () => {
      await this.page.reload();
      await this.assertInPage();
      await expect(this.signOutButton).toBeVisible();
    });
  }

  /** Clicks Sign Out and verifies the signed-out state through the supplied LoginPage. */
  async clickSignOutButton(login: LoginPage) {
    await test.step('Sign out and verify Sign In is visible and enabled and Overview closes', async () => {
      await this.signOutButton.click();
      await login.expectSignedOut();
    });
  }
}
