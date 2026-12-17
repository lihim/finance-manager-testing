import { expect, test } from '@playwright/test';
import { BaseTest } from './helpers/base-test';

// Run against the AI branch locally by default. The demo chat appears only with demoAiAssistant on.
test.use({ baseURL: process.env.AI_TEST_BASE_URL ?? 'http://localhost:5173' });

const dateQuestion = 'Was the purchase today or on another day?';

class AiPurchaseTest extends BaseTest {
  /** The demo route answers each message with the next canned reply, so the real model is never called. */
  private async fakeDemoRoute(answers: object[]) {
    await this.page.route('**/api/demo/ai/chat', route =>
      route.fulfill({ json: answers.shift() }));
  }

  private async send(text: string) {
    await this.page.getByRole('textbox', { name: 'Message AI' }).fill(text);
    await this.page.getByRole('button', { name: 'Send', exact: true }).click();
  }

  async verifyMissingDateIsAskedThenPurchaseIsSaved() {
    await this.fakeDemoRoute([
      {
        tool: 'add_purchase',
        kind: 'follow_up',
        question: dateQuestion,
        draft: {
          description: 'Lamp', amountMinor: 12000, purchaseDate: null, cardHint: 'Visa', installmentCount: 1,
          vendor: null, category: null, discountBasisPoints: null,
        },
      },
      {
        tool: 'add_purchase',
        kind: 'complete',
        purchaseInput: {
          card: 'Visa •• 4582', purchaseDate: '2026-12-03', description: 'Lamp', originalAmountMinor: 12000,
          installmentCount: 1, firstChargeMonth: '2026-12',
        },
      },
    ]);
    await this.openDemoWorkspace(new Date('2026-12-03T10:00:00Z'));
    const conversation = this.page.getByRole('log', { name: 'AI conversation' });

    await test.step('Describe a purchase without a date', async () => {
      await this.page.getByRole('button', { name: 'AI Assistant', exact: true }).click();
      await this.send('A lamp for 120 on Visa');
    });

    await test.step('Verify the assistant asks for the missing date', async () => {
      await expect(conversation.getByText(dateQuestion, { exact: true })).toBeVisible();
    });

    await test.step('Answer the date and verify the purchase is saved', async () => {
      await this.send('Today');
      await expect(conversation.getByText('Purchase added.')).toBeVisible();
    });
  }
}

test('AI-PURCHASE-FE-001: ask for a missing date, then save the purchase', async ({ page }) => {
  await new AiPurchaseTest(page).verifyMissingDateIsAskedThenPurchaseIsSaved();
});
