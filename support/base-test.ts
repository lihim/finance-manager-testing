import type { Page } from '@playwright/test';

type OwnerTestSession = {
  appURL: string;
  supabaseURL: string;
  publishableKey: string;
  email: string;
  password: string;
};

export abstract class BaseTest {
  constructor(protected readonly page: Page) {}

  protected async openOwnerWorkspace(options: OwnerTestSession) {
    const appURL = new URL(options.appURL);
    const supabaseURL = new URL(options.supabaseURL);
    if (supabaseURL.protocol !== 'https:') {
      throw new Error('Owner test authentication requires an HTTPS Supabase URL.');
    }

    const response = await this.page.request.post(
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
      await this.page.addInitScript(({ origin, key, session }) => {
        if (location.origin !== origin || sessionStorage.getItem(key)) return;
        localStorage.setItem(key, JSON.stringify(session));
        sessionStorage.setItem(key, 'initialized');
      }, {
        origin: appURL.origin,
        key: `finance-manager-owner-session-${supabaseURL.host}`,
        session,
      });
    } finally {
      await response.dispose();
    }

    await this.page.goto(new URL('/', appURL).href);
  }

  protected async openDemoWorkspace(now: Date) {
    await this.page.clock.setFixedTime(now);
    await this.page.addInitScript(() => {
      const initialized = 'playwright-demo-session-initialized';
      if (window !== window.top || sessionStorage.getItem(initialized)) return;
      sessionStorage.setItem('finance-manager-demo-active-v1', 'demo');
      sessionStorage.setItem(initialized, 'true');
    });
    await this.page.goto('/');
  }
}
