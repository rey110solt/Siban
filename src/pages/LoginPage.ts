import { Page, Locator } from '@playwright/test';

export class LoginPage {
  readonly page: Page;
  readonly phoneInput: Locator;
  readonly submitPhoneBtn: Locator;
  readonly otpInput: Locator;
  readonly submitOtpBtn: Locator;

  constructor(page: Page) {
    this.page = page;
    this.phoneInput = page.locator('input[type="tel"], input[placeholder*="شماره"], input').first();
    this.submitPhoneBtn = page.locator('button:has-text("ادامه"), button[type="submit"]').first();
    this.otpInput = page.locator('input[autocomplete="one-time-code"], input[type="text"]').first();
    this.submitOtpBtn = page.locator('button:has-text("ورود"), button:has-text("تایید"), button[type="submit"]').first();
  }

  async goto() {
    await this.page.goto('https://testinvest.sibpay.ir');
  }

  async waitForLoginForm(): Promise<void> {
    await this.phoneInput.waitFor({ state: 'visible', timeout: 15000 });
  }

  async submitPhone(phone: string): Promise<void> {
    await this.phoneInput.fill(phone);
    await this.submitPhoneBtn.click();
  }

  async submitOtp(otp: string): Promise<void> {
    await this.otpInput.waitFor({ state: 'visible', timeout: 15000 });
    await this.otpInput.fill(otp);
    await this.submitOtpBtn.click();
  }
}
