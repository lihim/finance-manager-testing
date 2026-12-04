import type { Page } from '@playwright/test';
import { signInOwner } from './owner-auth';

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
    const session = await signInOwner(this.page.request, options);
    await this.page.addInitScript(({ origin, key, session }) => {
      if (location.origin !== origin || sessionStorage.getItem(key)) return;
      localStorage.setItem(key, JSON.stringify(session));
      sessionStorage.setItem(key, 'initialized');
    }, {
      origin: appURL.origin,
      key: `finance-manager-owner-session-${new URL(options.supabaseURL).host}`,
      session,
    });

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
