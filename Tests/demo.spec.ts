import { expect, test } from '@playwright/test';
import { BaseTest } from '../support/base-test';
import { loginText } from '../support/expected-text';

class DemoTest extends BaseTest {
  async verifyDemoIsOffered() {
    await this.page.goto('/');
    await expect(this.page.getByRole('button', { name: loginText.tryDemo, exact: true })).toBeVisible();
  }
}

test('the home page offers a demo', async ({ page }) => {
  await new DemoTest(page).verifyDemoIsOffered();
});
