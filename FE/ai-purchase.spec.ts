import { expect, test } from '@playwright/test';
import { BaseTest } from './helpers/base-test';

// Run against the AI branch locally by default.
test.use({ baseURL: process.env.AI_TEST_BASE_URL ?? 'http://localhost:5173' });

class AiPurchaseTest extends BaseTest {
  async verifyMissingDatePromptsForClarification() {
    await this.openDemoWorkspace(new Date('2026-12-03T10:00:00Z'));

    await test.step('Submit the sample purchase without a date', async () => {
      await this.page.getByRole('button', { name: 'AI Assistant', exact: true }).click();
      const chat = this.page.getByRole('complementary', { name: 'AI Assistant' });
      await chat.getByRole('button', { name: /^Try an example/ }).click();
      await chat.getByRole('button', { name: 'Send', exact: true }).click();
    });

    await test.step('Verify the assistant asks for the missing date', async () => {
      const conversation = this.page.getByRole('log', { name: 'AI conversation' });
      await expect(conversation.getByText('Was the purchase today or on another day?', { exact: true })).toBeVisible();
      await expect(this.page.getByRole('textbox', { name: 'Message AI' }))
        .toHaveAttribute('placeholder', 'Today, yesterday, or YYYY-MM-DD');
    });
  }
}

test('AI-PURCHASE-FE-001: ask for the date when a purchase request omits it', async ({ page }) => {
  await new AiPurchaseTest(page).verifyMissingDatePromptsForClarification();
});
