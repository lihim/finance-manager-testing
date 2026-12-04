import type { APIRequestContext } from '@playwright/test';
import { ownerApiHeaders } from './owner-auth';

export async function getCards(request: APIRequestContext) {
  return request.get('/api/cards', {
    headers: await ownerApiHeaders(request),
    maxRedirects: 0,
  });
}
