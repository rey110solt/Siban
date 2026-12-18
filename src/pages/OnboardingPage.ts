import { Page, Locator } from '@playwright/test';

export class OnboardingPage {
  readonly page: Page;
  readonly skipButton: Locator;
  readonly nextArrowButton: Locator;
  readonly investButton: Locator;

  constructor(page: Page) {
    this.page = page;
    
    // ۱. دکمه "رد کردن" بالا سمت چپ (بر اساس متن فارسی)
    this.skipButton = page.getByText('رد کردن', { exact: true });

    // ۲. دکمه فلش بعدی (سمت راست دکمه سرمایه‌گذاری) یا هر دکمه بعدی
    this.nextArrowButton = page.locator('button:has(svg), button:has-text("بعدی")').last();

    // ۳. دکمه آبی رنگ بزرگ پایین (سرمایه گذاری)
    this.investButton = page.getByRole('button', { name: 'سرمایه گذاری' });
  }

  /**
   * بررسی وجود صفحه Onboarding با چک کردن المان «رد کردن» یا دکمه «سرمایه گذاری»
   */
  async isPresent(timeoutMs: number = 6000): Promise<boolean> {
    try {
      // اگر دکمه "رد کردن" یا "سرمایه گذاری" روی صفحه باشد یعنی در آنبوردینگ هستیم
      const indicator = this.skipButton.or(this.investButton).first();
      await indicator.waitFor({ state: 'visible', timeout: timeoutMs });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * کلیک روی «رد کردن» بالا سمت چپ
   */
  async skip(): Promise<void> {
    if (await this.skipButton.isVisible()) {
      await this.skipButton.click();
      await this.page.waitForTimeout(600);
    }
  }

  /**
   * رد کردن اسلایدها با دکمه فلش یا سرمایه گذاری تا رسیدن به صفحه لاگین
   */
  async navigateToEnd(): Promise<void> {
    // حداکثر ۶ بار تلاش برای رد کردن اسلایدها
    for (let i = 0; i < 6; i++) {
      if (await this.nextArrowButton.isVisible()) {
        await this.nextArrowButton.click();
        await this.page.waitForTimeout(500);
      } else if (await this.investButton.isVisible()) {
        await this.investButton.click();
        await this.page.waitForTimeout(500);
        break;
      } else {
        break;
      }
    }
  }
}
