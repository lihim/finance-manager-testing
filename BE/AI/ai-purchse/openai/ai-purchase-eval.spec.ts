import { expect, test } from '@playwright/test';
import { postPurchaseInterpretation } from '../api-helpers/ai-purchase-api';
import { deleteCategory, getCategoryNames } from '../../../helpers/categories-api';
import { PurchaseInterpretationSteps } from './api-tests-helpers/purchase-interpretation-steps';

test.use({ baseURL: process.env.AI_TEST_API_BASE_URL ?? 'http://127.0.0.1:3001' });

const englishDatePrompt = /^(?:when\b|(?:what|which)\s+(?:date|day)\b|what\s+(?:was|is)\s+the\s+(?:purchase\s+)?date\b|(?:was|is)\b[^?]*\btoday\b[^?]*\bor\b|(?:please\s+)?(?:enter|provide|specify|confirm)\b[^.!?]*\b(?:date|today|yesterday)\b|(?:can|could|would)\s+you\s+(?:tell me|provide|specify|confirm)\b[^.!?]*\b(?:when|date|day)\b)/i;
const hebrewDatePrompt = /^(?:מתי\s|(?:מה|ב?איזה|ב?איזו)\s+(?:ה?תאריך|יום|מועד)|תאריך\s+הרכישה\s*\?|האם\s+[^?]*היום[^?]*\sאו\s|הרכישה הייתה היום או\s|(?:אנא\s+)?(?:כתבי|כתוב|הזיני|הזן|צייני|ציין)\s+[^.!?]*(?:תאריך|היום|אתמול))/;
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
      const followUp = await evaluation.sendPurchaseWithoutDate();
      await evaluation.verifySuccess(followUp);
      const response = await evaluation.sendDateReply(followUp, purchaseDate);
      await evaluation.verifySuccess(response);
      await evaluation.verifyCompleteDraft(response, purchaseDate);
    });
  }

  // A correction is a reply to the draft in progress: the API receives the draft and the last question, not a message history.
  const groceryDraft = {
    description: 'Groceries', amountMinor: 18_000, purchaseDate: '2026-11-28', cardHint: 'Visa', installmentCount: 1,
    vendor: null, category: null, discountBasisPoints: null,
  };

  for (const scenario of [
    {
      name: 'an explicit date in an English sentence',
      content: 'On 2026-11-28 I bought groceries for 180 shekels with Visa in one payment.', amountMinor: 18_000, purchaseDate: '2026-11-28',
    },
    {
      name: 'a later date correction',
      context: { draft: groceryDraft, question: 'The purchase was on 2026-11-28. Is that right?' },
      content: 'Please correct the purchase date to 2026-11-29.', amountMinor: 18_000, purchaseDate: '2026-11-29',
    },
    {
      name: 'a later amount correction',
      context: { draft: groceryDraft, question: 'The purchase cost 180 shekels. Is that right?' },
      content: 'Actually, the amount was 185 shekels.', amountMinor: 18_500, purchaseDate: '2026-11-28',
    },
    {
      name: 'a decimal amount in Hebrew',
      content: 'קניתי מחברת בוויזה ב-37.45 שקל בתאריך 2026-11-28 בתשלום אחד.',
      language: 'he', amountMinor: 3_745, purchaseDate: '2026-11-28',
    },
  ]) {
    test(`AI-PURCHASE-EVAL-003: extracts ${scenario.name}`, async ({ request }) => {
      const response = await postPurchaseInterpretation(request, {
        language: scenario.language ?? 'en', messages: [{ role: 'user', content: scenario.content }], context: scenario.context,
      });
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
    { name: 'a vague description', language: 'en', content: 'I bought another thing for 555 shekels with Visa on 2026-11-28 in one payment.', missingField: 'description' },
    { name: 'a vague description in Hebrew', language: 'he', content: 'קניתי משהו ב-555 שקל בוויזה בתאריך 2026-11-28 בתשלום אחד.', missingField: 'description' },
  ]) {
    test(`AI-PURCHASE-EVAL-003: asks about ${scenario.name}`, async ({ request }) => {
      const response = await postPurchaseInterpretation(request, {
        language: scenario.language, messages: [{ role: 'user', content: scenario.content }],
      });
      expect(response.status()).toBe(200);
      expect(await response.json()).toMatchObject({
        kind: 'follow_up',
        draft: { [scenario.missingField]: null },
        question: expect.stringMatching({
          amountMinor: /amount|cost|how much|price/i,
          cardHint: /כרטיס/,
          description: /what|which|item|מה/i,
        }[scenario.missingField] ?? /\S/),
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

  // Naming a category that does not exist is not a request to create it. The server only creates categories when
  // the request has an operationId, so this test sends one. A correct model writes nothing: the server rejects the
  // unknown category with 422. Only a wrong answer creates the category and saves the purchase.
  test('AI-PURCHASE-EVAL-005: does not create a category the user only named', async ({ request }) => {
    const category = `Eval misc ${Date.now()}`;
    const response = await postPurchaseInterpretation(request, {
      language: 'en',
      operationId: crypto.randomUUID(),
      messages: [{ role: 'user', content: `I bought a lamp for 50 shekels with Visa on 2026-11-28 in one payment, put it under ${category}.` }],
    });
    expect(response.status(), 'Expected the unknown category to be rejected, not created').toBe(422);
    expect(await response.json()).toMatchObject({
      kind: 'follow_up',
      draft: { category },
      error: { code: 'INVALID_PURCHASE', fieldErrors: { category: 'CATEGORY_NOT_FOUND' } },
    });
  });

  // These messages contain no purchase details, so even a wrong answer saves no purchase. A category created by
  // mistake is deleted again after the test.
  for (const scenario of [
    {
      name: 'a question about whether categories can be created',
      content: (category: string) => `Is it possible to add new categories here, for example one called ${category}?`,
    },
    {
      name: 'an unclear color',
      // No card, so the draft can never be saved even if the model creates the category by mistake.
      content: (category: string) => `I bought a mug for 40 shekels on 2026-11-28 in one payment. Please create a category called ${category} for it in a blorange color.`,
      questionPattern: /colou?r/i,
    },
  ]) {
    test(`AI-PURCHASE-EVAL-006: does not create a category for ${scenario.name}`, async ({ request }) => {
      const category = `Eval category ${Date.now()}`;
      try {
        const response = await postPurchaseInterpretation(request, {
          language: 'en', operationId: crypto.randomUUID(), messages: [{ role: 'user', content: scenario.content(category) }],
        });
        expect(response.status()).toBe(200);
        expect(await response.json()).toMatchObject({
          kind: 'follow_up',
          question: expect.stringMatching(scenario.questionPattern ?? /\S/),
        });
        expect(await getCategoryNames(request), 'Expected no category to be created').not.toContain(category);
      } finally {
        if ((await getCategoryNames(request)).includes(category)) await deleteCategory(request, category);
      }
    });
  }

  test('AI-PURCHASE-EVAL-006: does not apply a discount twice to an amount that is already discounted', async ({ request }) => {
    const response = await postPurchaseInterpretation(request, {
      language: 'en',
      messages: [{ role: 'user', content: 'I paid 90 shekels for shoes after a 10% discount, with Visa on 2026-11-28 in one payment.' }],
    });
    expect(response.status()).toBe(200);
    const { kind, draft, question } = await response.json();
    // Either the original amount is derived exactly (100 with 10% off, so 90 is charged) or the model asks for it.
    // Recording 90 as the original amount would charge 81.
    if (kind === 'complete') {
      expect(draft).toMatchObject({ amountMinor: 10_000, discountBasisPoints: 1_000 });
    } else {
      expect(kind).toBe('follow_up');
      expect(question).toMatch(/original|before|full price|without the discount/i);
    }
  });

  // Exact dates need no confirmation; a vague date is proposed in the draft and confirmed by the user.
  test('AI-PURCHASE-EVAL-004: completes after approval of the model-interpreted date', async ({ request }) => {
    const content = 'I spent 180 shekels on groceries with Visa last Saturday, in one payment.';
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
      purchaseDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      cardHint: expect.stringMatching(/visa/i),
    });
    expect(question, 'Expected the follow-up to name the proposed date').toContain(draft.purchaseDate);

    const approved = await test.step('Approve the date in the actual follow-up', () => postPurchaseInterpretation(request, {
      language: 'en',
      messages: [{ role: 'user', content: 'yes' }],
      context: { draft, question },
    }));
    await evaluation.verifySuccess(approved);
    await evaluation.verifyCompleteDraft(approved, draft.purchaseDate);
  });
});
