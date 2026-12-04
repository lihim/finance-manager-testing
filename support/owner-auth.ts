import type { APIRequestContext } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseEnv } from 'node:util';

type OwnerCredentials = {
  supabaseURL: string;
  publishableKey: string;
  email: string;
  password: string;
};

export async function signInOwner(request: APIRequestContext, options: OwnerCredentials) {
  const supabaseURL = new URL(options.supabaseURL);
  if (supabaseURL.protocol !== 'https:') {
    throw new Error('Owner test authentication requires an HTTPS Supabase URL.');
  }

  const response = await request.post(
    new URL('/auth/v1/token?grant_type=password', supabaseURL).href,
    {
      headers: { apikey: options.publishableKey },
      data: { email: options.email, password: options.password },
      maxRedirects: 0,
    },
  );
  try {
    if (!response.ok()) {
      throw new Error(`Could not sign in to the owner test environment (HTTP ${response.status()}).`);
    }
    const session = await response.json();
    if (!session?.access_token || !session.refresh_token || !session.user) {
      throw new Error('Supabase did not return an owner test session.');
    }
    return session;
  } finally {
    await response.dispose();
  }
}

export async function ownerApiHeaders(request: APIRequestContext) {
  const appEnvPath = resolve(__dirname, '../../.env');
  const appEnv = existsSync(appEnvPath) ? parseEnv(readFileSync(appEnvPath, 'utf8')) : {};
  const supabaseURL = process.env.VITE_SUPABASE_URL ?? appEnv.VITE_SUPABASE_URL;
  const publishableKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? appEnv.VITE_SUPABASE_PUBLISHABLE_KEY;
  const email = process.env.PLAYWRIGHT_OWNER_EMAIL;
  const password = process.env.PLAYWRIGHT_OWNER_PASSWORD;

  if (!supabaseURL || !publishableKey || !email || !password) {
    throw new Error('Owner API tests require the app Supabase configuration and Playwright Owner credentials.');
  }

  const session = await signInOwner(request, { supabaseURL, publishableKey, email, password });
  return { Authorization: `Bearer ${session.access_token}` };
}
