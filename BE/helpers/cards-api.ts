import type { APIRequestContext } from '@playwright/test';
import { ownerApiHeaders } from './owner-auth';
import { reportApiCall } from './api-report';

export async function getCards(request: APIRequestContext) {
  const path = '/api/cards';
  const headers = await ownerApiHeaders(request);
  return reportApiCall('GET', path, () => request.get(path, {
    headers,
    maxRedirects: 0,
  }));
}
