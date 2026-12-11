import { expect, test, type Page } from '@playwright/test';
import { bankTransactionsText } from '../helpers/expected-text';

export class BankTransactionsPage {
  /** Binds the Bank Transactions page object to the current Playwright tab. */
  constructor(private readonly page: Page) {}

  /** Opens Bank Transactions from the workspace navigation and verifies its heading. */
  async open() {
    await test.step('Open Bank Transactions from the workspace navigation', async () => {
      await this.page.getByRole('navigation', { name: bankTransactionsText.navigation })
        .getByRole('button', { name: bankTransactionsText.page }).click();
      await expect(this.page.getByRole('heading', { name: bankTransactionsText.page, level: 2 })).toBeVisible();
    });
  }

  /** Locates the scrollable region containing the transactions table. */
  private get transactionsTable() {
    return this.page.getByRole('region', { name: bankTransactionsText.page, exact: true });
  }

  /** Locates the body rows of the transactions table. */
  get transactionRows() {
    return this.transactionsTable.locator('tbody tr');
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

  /** Locates the projected closing balance in the transactions table footer. */
  get projectedClosingBalance() {
    const closingRow = this.transactionsTable.getByRole('row').filter({
      has: this.page.getByRole('rowheader', { name: bankTransactionsText.projectedClosingBalance }),
    });
    return closingRow.getByRole('cell').first();
  }
}
