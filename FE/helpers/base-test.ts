import type { Page } from '@playwright/test';

export abstract class BaseTest {
  constructor(protected readonly page: Page) {}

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
