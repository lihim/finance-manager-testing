import { test, type APIResponse } from '@playwright/test';

async function attachJson(name: string, data: unknown) {
  await test.info().attach(name, {
    body: JSON.stringify(data, null, 2),
    contentType: 'application/json',
  });
}

export async function reportApiCall(
  method: 'GET' | 'POST' | 'DELETE',
  path: string,
  send: () => Promise<APIResponse>,
  body?: unknown,
) {
  const label = `${method} ${path}`;
  // Request options can contain bearer tokens. Attach only the synthetic payload.
  await attachJson(`${label} · Request`, { method, path, body });
  const startedAt = performance.now();
  let response: APIResponse;
  try {
    response = await send();
  } catch (error) {
    // Playwright transport errors can include request headers in their call log.
    const reason = error instanceof Error
      ? error.message.match(/\b(?:ECONNREFUSED|ECONNRESET|ETIMEDOUT|ENOTFOUND|EAI_AGAIN)\b/)?.[0]
      : undefined;
    const failure = { reason: reason ?? 'Transport error', durationMs: Math.round(performance.now() - startedAt) };
    await attachJson(`${label} · Connection failure`, failure);
    throw new Error(`${label} failed (${failure.reason}).`);
  }

  const durationMs = Math.round(performance.now() - startedAt);
  const responseBody = await response.json().catch(() => undefined);
  // The cards response can contain saved card names and IDs. Keep only its count.
  const details = path === '/api/cards'
    ? { cardCount: Array.isArray(responseBody?.cards) ? responseBody.cards.length : undefined, errorCode: responseBody?.error?.code }
    : { body: responseBody, bodyFormat: responseBody === undefined ? 'Non-JSON or unreadable' : 'JSON' };
  await attachJson(`${label} · Response`, { status: response.status(), durationMs, ...details });
  return response;
}
