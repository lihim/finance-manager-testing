import { expect, test } from '@playwright/test';
import { postPurchaseInterpretation } from '../api-helpers/ai-purchase-api';

test.use({ baseURL: process.env.AI_TEST_API_BASE_URL ?? 'http://127.0.0.1:3001' });

test('AI-PURCHASE-API-001: reject a conversation that starts with an assistant message', async ({ request }) => {
  const response = await postPurchaseInterpretation(request, {
    language: 'en',
    messages: [
      { role: 'assistant', content: 'Was the purchase today or on another day?' },
      { role: 'user', content: 'Yesterday' },
    ],
  });

  expect(response.status()).toBe(400);
  await expect(response.json()).resolves.toEqual({
    error: { code: 'INVALID_AI_PURCHASE_REQUEST' },
  });
});
