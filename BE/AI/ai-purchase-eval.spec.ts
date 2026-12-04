import { expect, test } from '@playwright/test';
import { postPurchaseInterpretation } from '../../support/ai-purchase-api';

test.use({ baseURL: process.env.AI_TEST_API_BASE_URL ?? 'http://127.0.0.1:3001' });

const missingDateCases = [
  {
    name: 'English purchase description',
    language: 'en',
    content: 'I spent 180 shekels on groceries with Visa.',
    dateWords: /\b(?:when|date|today|yesterday|day)\b/i,
  },
  {
    name: 'English purchase request with the card first',
    language: 'en',
    content: 'On my Visa, add a grocery purchase for ₪180.',
    dateWords: /\b(?:when|date|today|yesterday|day)\b/i,
  },
  {
    name: 'Hebrew purchase request',
    language: 'he',
    content: 'תוסיפי רכישה של 180 שקל בסופר בוויזה',
    dateWords: /מתי|תאריך|היום|אתמול|יום|מועד/,
  },
];

test.describe('Live purchase interpretation eval', () => {
  test.skip(process.env.RUN_LIVE_AI_EVALS !== '1', 'Set RUN_LIVE_AI_EVALS=1 to call the configured provider.');

  for (const { name, language, content, dateWords } of missingDateCases) {
    test(`asks for the missing date (${name})`, async ({ request }) => {
      const response = await postPurchaseInterpretation(request, {
        language,
        messages: [{ role: 'user', content }],
      });

      expect(response.status()).toBe(200);
      const interpretation = await response.json();
      expect(interpretation).toMatchObject({
        kind: 'follow_up',
        draft: {
          description: expect.stringMatching(/\S/),
          amountMinor: 18_000,
          purchaseDate: null,
          cardHint: expect.stringMatching(/visa|ויזה|וויזה/i),
        },
        question: expect.stringMatching(dateWords),
      });
    });
  }
});
