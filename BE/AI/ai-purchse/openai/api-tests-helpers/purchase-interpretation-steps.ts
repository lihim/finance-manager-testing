import { expect, test, type APIRequestContext, type APIResponse } from '@playwright/test';
import { postPurchaseInterpretation } from '../../api-helpers/ai-purchase-api';
import { getCards } from '../../../../helpers/cards-api';

/** Synthetic purchase text and the expected results for one eval case. */
type PurchaseTestCase = {
  language: string;
  content: string;
  datePrompt: RegExp; // Recognizes common ways to ask the user for a date.
  card: { name: string; aliases?: readonly string[] };
};

function normalizeCardName(name: string) {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

/** Keeps the API calls and assertions behind named steps in the Playwright report. */
export class PurchaseInterpretationSteps {
  /** Playwright supplies the HTTP client. The spec supplies the test case. */
  constructor(private readonly request: APIRequestContext, private readonly testCase: PurchaseTestCase) {}

  /** Checks the current workspace for the card named in the test before calling the model. */
  async verifyCardExists() {
    const { name, aliases = [] } = this.testCase.card;
    const expectedNames = [name, ...aliases].map(normalizeCardName);

    await test.step(`Verify ${name} exists in the current workspace card list`, async () => {
      const response = await getCards(this.request);
      expect(response.status(), 'GET /api/cards status').toBe(200);
      const { cards }: { cards: { name: string }[] } = await response.json();
      const exists = cards.some(card => {
        // A question can say “Visa” even when the saved label includes masked digits.
        const label = card.name.replace(/\s+•+\s*\d{4}$/, '');
        return expectedNames.includes(normalizeCardName(label));
      });
      expect(exists, `The test question names ${name}, but no matching card is configured`).toBe(true);
    });
  }

  /** Sends the example purchase as the first user message. */
  async sendPurchaseWithoutDate() {
    const { language, content } = this.testCase;
    return test.step('Send a purchase request without a date', () => postPurchaseInterpretation(this.request, {
      language,
      messages: [{ role: 'user', content }],
    }));
  }

  /** Sends a scripted conversation ending with the user supplying the date. */
  async sendPurchaseWithDateReply(purchaseDate: string) {
    const { language, content } = this.testCase;
    return test.step(`Send the conversation with ${purchaseDate} as the user’s reply`, () => postPurchaseInterpretation(this.request, {
      language,
      messages: [
        { role: 'user', content },
        { role: 'assistant', content: language === 'he' ? 'מתי הייתה הרכישה?' : 'When was the purchase?' },
        { role: 'user', content: purchaseDate },
      ],
    }));
  }

  /** Checks the HTTP status before the test inspects the response body. */
  async verifySuccess(response: APIResponse) {
    await test.step('Verify the API returns HTTP 200', () => expect(response.status()).toBe(200));
  }

  /** Checks that the draft preserves the purchase details and leaves the date unset. */
  async verifyDraftWithoutDate(response: APIResponse) {
    const { card } = this.testCase;
    await test.step(`Verify the draft retains ₪180 and ${card.name} and leaves the date empty`, async () => {
      const interpretation = await response.json();
      expect(interpretation).toMatchObject({
        draft: {
          description: expect.stringMatching(/\S/),
          amountMinor: 18_000, // ₪180 expressed in agorot.
          purchaseDate: null,
        },
      });
      this.verifyCardHint(interpretation.draft.cardHint);
    });
  }

  /** Checks the follow-up status and whether the text prompts the user for a date. */
  async verifyDateFollowUpQuestion(response: APIResponse) {
    await test.step('Verify the response is a follow-up that asks for the date', async () => {
      const interpretation = await response.json();
      expect(interpretation).toMatchObject({
        kind: 'follow_up',
        question: expect.stringMatching(/\S/),
      });

      // A reply can explain what is missing, then ask for the date after a dash.
      const clauses = interpretation.question.trim().split(/(?<=[.!?])\s+|\s+[—–-]\s+/);
      expect(clauses, 'Expected the follow-up to ask for the purchase date')
        .toEqual(expect.arrayContaining([expect.stringMatching(this.testCase.datePrompt)]));
    });
  }

  /** Checks that the draft becomes complete with the date supplied by the user. */
  async verifyCompleteDraft(response: APIResponse, purchaseDate: string) {
    const { card } = this.testCase;
    await test.step(`Verify the complete draft contains ₪180, ${card.name}, and ${purchaseDate}`, async () => {
      const interpretation = await response.json();
      expect(interpretation).toMatchObject({
        kind: 'complete',
        draft: { amountMinor: 18_000, purchaseDate },
      });
      this.verifyCardHint(interpretation.draft.cardHint);
    });
  }

  /** Checks whether the returned hint mentions the test case’s card name or an accepted alias. */
  private verifyCardHint(hint: unknown) {
    const { name, aliases = [] } = this.testCase.card;
    const normalizedHint = typeof hint === 'string' ? normalizeCardName(hint) : '';
    const matches = [name, ...aliases].map(normalizeCardName)
      .some(cardName => cardName.length > 0 && normalizedHint.includes(cardName));
    expect(matches, `Expected the card hint to mention ${name}; received ${JSON.stringify(hint)}`).toBe(true);
  }
}
