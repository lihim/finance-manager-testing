import { test } from '@playwright/test';
import { PurchaseInterpretationSteps } from './api-tests-helpers/purchase-interpretation-steps';

test.use({ baseURL: process.env.AI_TEST_API_BASE_URL ?? 'http://127.0.0.1:3001' });

const englishDatePrompt = /^(?:when\b|(?:what|which)\s+(?:date|day)\b|(?:was|is)\b[^?]*\btoday\b[^?]*\bor\b|(?:please\s+)?(?:enter|provide|specify|confirm)\b[^.!?]*\b(?:date|today|yesterday)\b|(?:can|could|would)\s+you\s+(?:tell me|provide|specify|confirm)\b[^.!?]*\b(?:when|date|day)\b)/i;
const hebrewDatePrompt = /^(?:מתי\s|(?:מה|באיזה|באיזו)\s+(?:ה?תאריך|יום|מועד)|האם\s+[^?]*היום[^?]*\sאו\s|הרכישה הייתה היום או\s|(?:אנא\s+)?(?:כתבי|כתוב|הזיני|הזן|צייני|ציין)\s+[^.!?]*(?:תאריך|היום|אתמול))/;
const visa = { name: 'Visa', aliases: ['ויזה', 'וויזה'] };

const missingDateCases = [
  {
    name: 'English purchase description',
    language: 'en',
    content: 'I spent 180 shekels on groceries with Visa.',
    datePrompt: englishDatePrompt,
    card: visa,
  },
  {
    name: 'English purchase request with the card first',
    language: 'en',
    content: 'On my Visa, add a grocery purchase for ₪180.',
    datePrompt: englishDatePrompt,
    card: visa,
  },
  {
    name: 'Hebrew purchase request',
    language: 'he',
    content: 'תוסיפי רכישה של 180 שקל בסופר בוויזה',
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
});
