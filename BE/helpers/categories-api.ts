import type { APIRequestContext } from '@playwright/test';
import { ownerApiHeaders } from './owner-auth';
import { reportApiCall } from './api-report';

export async function getCategoryNames(request: APIRequestContext): Promise<string[]> {
  const path = '/api/categories';
  const headers = await ownerApiHeaders(request);
  const response = await reportApiCall('GET', path, () => request.get(path, { headers, maxRedirects: 0 }));
  if (!response.ok()) throw new Error(`GET ${path} failed with HTTP ${response.status()}`);
  const { categories }: { categories: string[] } = await response.json();
  return categories;
}

/** Removes a category an eval may have created by mistake. */
export async function deleteCategory(request: APIRequestContext, name: string) {
  const path = '/api/categories';
  const headers = await ownerApiHeaders(request);
  return reportApiCall('DELETE', path, () => request.delete(path, { headers, maxRedirects: 0, data: { name } }), { name });
}
