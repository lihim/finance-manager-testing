import { expect, test } from '@playwright/test';
import { BankTransactionsPage } from './Pages/bank-transactions-page';
import { OverviewPage } from './Pages/overview-page';
import { BaseTest } from './helpers/base-test';
import { bankTransactionsText, demoTransactionText, overviewText } from './helpers/expected-text';

class OverviewTest extends BaseTest {
  async verifyCurrentMonthOnOpen() {
    const overviewPage = new OverviewPage(this.page);
    const bankTransactionsPage = new BankTransactionsPage(this.page);
    const now = new Date();
    await this.openDemoWorkspace(now);

    const monthFormat = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jerusalem',
      year: 'numeric',
      month: '2-digit',
    });
    const monthParts = monthFormat.formatToParts(now);
    const year = monthParts.find(({ type }) => type === 'year')!.value;
    const month = monthParts.find(({ type }) => type === 'month')!.value;
    const money = new Intl.NumberFormat('en-IL', { style: 'currency', currency: 'ILS' });
    const amount = (minor: number) => money.format(minor / 100);

    await test.step('Open Monthly Overview and verify the current month', async () => {
      await overviewPage.assertInPage();
      await expect(overviewPage.heading).toBeVisible();
      await expect(overviewPage.monthPicker).toHaveValue(month);
      await expect(overviewPage.yearInput).toHaveValue(year);
      await expect(overviewPage.openingBalanceDate(`01/${month}/${year}`)).toBeVisible();

      const summaryAmounts = [
        { heading: overviewText.openingBankBalance, minor: 1_728_212 },
        { heading: overviewText.totalIncome, minor: 978_500 },
        { heading: overviewText.totalExpenses, minor: 881_138 },
      ];
      for (const { heading, minor } of summaryAmounts) {
        await expect(overviewPage.summaryAmount(heading, amount(minor))).toBeVisible();
      }
    });

    await bankTransactionsPage.open();

    await test.step('Verify the current month\'s bank transactions and closing balance', async () => {
      const expectedRows = [
        { day: '01', kind: bankTransactionsText.income, description: demoTransactionText.salary, minor: 960_000, balance: 2_688_212 },
        { day: '02', kind: bankTransactionsText.cardCharge, description: demoTransactionText.isracard, minor: 149_713, balance: 2_538_499 },
        { day: '05', kind: bankTransactionsText.expense, description: demoTransactionText.rent, minor: 480_000, balance: 2_058_499 },
        { day: '05', kind: bankTransactionsText.cardCharge, description: demoTransactionText.mastercard, minor: 122_400, balance: 1_936_099 },
        { day: '10', kind: bankTransactionsText.cardCharge, description: demoTransactionText.visa, minor: 110_025, balance: 1_826_074 },
        { day: '12', kind: bankTransactionsText.income, description: demoTransactionText.travelReimbursement, minor: 18_500, balance: 1_844_574 },
        { day: '18', kind: bankTransactionsText.expense, description: demoTransactionText.bankTransfer, minor: 19_000, balance: 1_825_574 },
      ];

      await expect(bankTransactionsPage.transactionRows).toHaveCount(expectedRows.length);
      for (const [index, expected] of expectedRows.entries()) {
        const row = bankTransactionsPage.transactionRow(index);
        await expect(row.date).toHaveText(`${expected.day}/${month}/${year}`);
        await expect(row.type).toContainText(expected.kind);
        await expect(row.description).toContainText(expected.description);
        const sign = expected.kind === bankTransactionsText.income ? '+' : '';
        await expect(row.amount).toHaveText(sign + amount(expected.minor));
        await expect(row.balance).toHaveText(amount(expected.balance));
      }

      await expect(bankTransactionsPage.projectedClosingBalance).toHaveText(amount(1_825_574));
    });
  }
}

test('OVERVIEW-001: show the current month\'s summary and transactions', async ({ page }) => {
  await new OverviewTest(page).verifyCurrentMonthOnOpen();
});
