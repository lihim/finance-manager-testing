import { expect, test } from '@playwright/test';
import { postPurchaseInterpretation } from '../api-helpers/ai-purchase-api';

test.use({ baseURL: process.env.AI_TEST_API_BASE_URL ?? 'http://127.0.0.1:3001' });

for (const scenario of [
  {
    name: 'an assistant message instead of a user message',
    messages: [{ role: 'assistant', content: 'Was the purchase today or on another day?' }],
  },
  {
    // The conversation so far travels as context (draft and last question), not as a message history.
    name: 'a message history instead of one user message',
    messages: [
      { role: 'user', content: 'I bought groceries for 180 shekels with Visa.' },
      { role: 'assistant', content: 'Was the purchase today or on another day?' },
      { role: 'user', content: 'Yesterday' },
    ],
  },
]) {
  test(`AI-PURCHASE-API-001: reject ${scenario.name}`, async ({ request }) => {
    const response = await postPurchaseInterpretation(request, { language: 'en', messages: scenario.messages });

    expect(response.status()).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: { code: 'INVALID_AI_PURCHASE_REQUEST' },
    });
  });
}
