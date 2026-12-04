import type { APIRequestContext } from '@playwright/test';
import { ownerApiHeaders } from '../../../helpers/owner-auth';
import { reportApiCall } from '../../../helpers/api-report';

export async function postPurchaseInterpretation(request: APIRequestContext, payload: unknown) {
  const path = '/api/ai/purchase-interpretation';
  const headers = await ownerApiHeaders(request);
  return reportApiCall('POST', path, () => request.post(path, {
    headers,
    maxRedirects: 0,
    data: payload,
  }), payload);
}
