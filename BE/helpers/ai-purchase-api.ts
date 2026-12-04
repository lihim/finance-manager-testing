import type { APIRequestContext } from '@playwright/test';
import { ownerApiHeaders } from './owner-auth';

export async function postPurchaseInterpretation(request: APIRequestContext, payload: unknown) {
  return request.post('/api/ai/purchase-interpretation', {
    headers: await ownerApiHeaders(request),
    maxRedirects: 0,
    data: payload,
  });
}
