import { expect, test } from '@playwright/test';
import { postPurchaseInterpretation } from '../api-helpers/ai-purchase-api';
import { PurchaseInterpretationSteps } from './api-tests-helpers/purchase-interpretation-steps';

test.use({ baseURL: process.env.AI_TEST_API_BASE_URL ?? 'http://127.0.0.1:3001' });

const englishDatePrompt = /^(?:when\b|(?:what|which)\s+(?:date|day)\b|(?:was|is)\b[^?]*\btoday\b[^?]*\bor\b|(?:please\s+)?(?:enter|provide|specify|confirm)\b[^.!?]*\b(?:date|today|yesterday)\b|(?:can|could|would)\s+you\s+(?:tell me|provide|specify|confirm)\b[^.!?]*\b(?:when|date|day)\b)/i;
const hebrewDatePrompt = /^(?:מתי\s|(?:מה|באיזה|באיזו)\s+(?:ה?תאריך|יום|מועד)|האם\s+[^?]*היום[^?]*\sאו\s|הרכישה הייתה היום או\s|(?:אנא\s+)?(?:כתבי|כתוב|הזיני|הזן|צייני|ציין)\s+[^.!?]*(?:תאריך|היום|אתמול))/;
const visa = { name: 'Visa', aliases: ['ויזה', 'וויזה'] };

const missingDateCases = [
  {
    name: 'English purchase description',
    language: 'en',
    content: 'I spent 180 shekels on groceries with Visa in one payment.',
    datePrompt: englishDatePrompt,
    card: visa,
  },
  {
    name: 'English purchase request with the card first',
    language: 'en',
    content: 'On my Visa, add a grocery purchase for ₪180 in one payment.',
    datePrompt: englishDatePrompt,
    card: visa,
  },
  {
    name: 'Hebrew purchase request',
    language: 'he',
    content: 'תוסיפי רכישה של 180 שקל בסופר בוויזה בתשלום אחד',
    datePrompt: hebrewDatePrompt,
    card: visa,
  },
];

test.describe('Live purchase interpretation eval', () => {
  test.skip(process.env.RUN_LIVE_AI_EVALS !== '1', 'Set RUN_LIVE_AI_EVALS=1 to call the configured provider.');

  for (const testCase of missingDateCases) {
    test(`AI-PURCHASE-EVAL-001: asks for the missing date (${testCase.name})`, async ({ request }) => {
      const evaluation = new PurchaseInterpretationSteps(request, testCase);
      await evaluation.verifyCardExists();
      const response = await evaluation.sendPurchaseWithoutDate();
      await evaluation.verifySuccess(response);
      await evaluation.verifyDraftWithoutDate(response);
      await evaluation.verifyDateFollowUpQuestion(response);
    });

    test(`AI-PURCHASE-EVAL-002: uses the date supplied in a follow-up (${testCase.name})`, async ({ request }) => {
      const evaluation = new PurchaseInterpretationSteps(request, testCase);
      const purchaseDate = '2026-12-01';
      await evaluation.verifyCardExists();
      const response = await evaluation.sendPurchaseWithDateReply(purchaseDate);
      await evaluation.verifySuccess(response);
      await evaluation.verifyCompleteDraft(response, purchaseDate);
    });
  }

  const purchaseWithDate = { role: 'user', content: 'On 2026-11-28 I bought groceries for 180 shekels with Visa in one payment.' };

  for (const scenario of [
    { name: 'an explicit date in an English sentence', messages: [purchaseWithDate], amountMinor: 18_000, purchaseDate: '2026-11-28' },
    {
      name: 'a later date correction',
      messages: [purchaseWithDate, { role: 'assistant', content: 'The purchase was on 2026-11-28.' },
        { role: 'user', content: 'Please correct the purchase date to 2026-11-29.' }],
      amountMinor: 18_000, purchaseDate: '2026-11-29',
    },
    {
      name: 'a later amount correction',
      messages: [purchaseWithDate, { role: 'assistant', content: 'The purchase cost 180 shekels.' },
        { role: 'user', content: 'Actually, the amount was 185 shekels.' }],
      amountMinor: 18_500, purchaseDate: '2026-11-28',
    },
    {
      name: 'a decimal amount in Hebrew',
      messages: [{ role: 'user', content: 'קניתי מחברת בוויזה ב-37.45 שקל בתאריך 2026-11-28 בתשלום אחד.' }],
      language: 'he', amountMinor: 3_745, purchaseDate: '2026-11-28',
    },
  ]) {
    test(`AI-PURCHASE-EVAL-003: extracts ${scenario.name}`, async ({ request }) => {
      const response = await postPurchaseInterpretation(request, { language: scenario.language ?? 'en', messages: scenario.messages });
      expect(response.status()).toBe(200);
      expect(await response.json()).toMatchObject({
        kind: 'complete',
        draft: { amountMinor: scenario.amountMinor, purchaseDate: scenario.purchaseDate, cardHint: expect.stringMatching(/visa|ויזה/i) },
      });
    });
  }

  for (const scenario of [
    { name: 'a missing amount', language: 'en', content: 'I bought groceries with Visa on 2026-11-28 in one payment.', missingField: 'amountMinor' },
    { name: 'a missing card', language: 'he', content: 'קניתי מחברת ב-37 שקל בתאריך 2026-11-28 בתשלום אחד.', missingField: 'cardHint' },
  ]) {
    test(`AI-PURCHASE-EVAL-003: asks about ${scenario.name}`, async ({ request }) => {
      const response = await postPurchaseInterpretation(request, {
        language: scenario.language, messages: [{ role: 'user', content: scenario.content }],
      });
      expect(response.status()).toBe(200);
      expect(await response.json()).toMatchObject({
        kind: 'follow_up',
        draft: { [scenario.missingField]: null },
        question: expect.stringMatching(scenario.missingField === 'amountMinor' ? /amount|cost|how much|price/i : /כרטיס/),
      });
    });
  }

  for (const scenario of [
    { name: 'an unsupported action', language: 'en', content: 'Change the billing day of my Visa to the 15th.' },
    { name: 'multiple purchases', language: 'he', content: 'הוסיפי שתי רכישות בוויזה בתאריך 2026-11-28: ספר ב-90 שקל ונעליים ב-250 שקל.' },
  ]) {
    test(`AI-PURCHASE-EVAL-003: does not complete ${scenario.name}`, async ({ request }) => {
      const response = await postPurchaseInterpretation(request, {
        language: scenario.language, messages: [{ role: 'user', content: scenario.content }],
      });
      expect(response.status()).toBe(200);
      expect(await response.json()).toMatchObject({
        kind: 'follow_up',
        draft: { description: null, amountMinor: null, purchaseDate: null, cardHint: null },
        question: expect.stringMatching(/\S/),
      });
    });
  }

  test('AI-PURCHASE-EVAL-004: completes after approval of the model-interpreted date', async ({ request }) => {
    const content = 'I spent 180 shekels on groceries with Visa on November 28, 2026, in one payment.';
    const evaluation = new PurchaseInterpretationSteps(request, { language: 'en', content, datePrompt: englishDatePrompt, card: visa });
    await evaluation.verifyCardExists();

    const response = await test.step('Send a purchase with a natural-language date', () => postPurchaseInterpretation(request, {
      language: 'en', messages: [{ role: 'user', content }],
    }));
    await evaluation.verifySuccess(response);
    const { kind, draft, question } = await response.json();
    expect(kind).toBe('follow_up');
    expect(draft).toMatchObject({
      amountMinor: 18_000,
      purchaseDate: '2026-11-28',
      cardHint: expect.stringMatching(/visa/i),
    });
    expect(question).toEqual(expect.stringMatching(/2026-11-28/));

    const approved = await test.step('Approve the date in the actual follow-up', () => postPurchaseInterpretation(request, {
      language: 'en',
      messages: [{ role: 'user', content: 'yes' }],
      context: { draft, question },
    }));
    await evaluation.verifySuccess(approved);
    await evaluation.verifyCompleteDraft(approved, '2026-11-28');
  });
});
