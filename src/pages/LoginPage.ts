import { Page, Locator } from '@playwright/test';

export class LoginPage {
  readonly page: Page;
  readonly phoneInput: Locator;
  readonly submitPhoneButton: Locator;
  readonly otpInput: Locator;
  readonly submitOtpButton: Locator;
  readonly userDashboardIndicator: Locator;

  constructor(page: Page) {
    this.page = page;
    // انتخابگرهای فرضی بر اساس ساختار معمول اینپوت‌های موبایل و OTP
    this.phoneInput = page.locator('input[type="tel"], input[name="mobile"], input#phone');
    this.submitPhoneButton = page.locator('button:has-text("ادامه"), button:has-text("ورود"), button[type="submit"]');
    this.otpInput = page.locator('input[name="otp"], input.otp-input, input[aria-label*="رمز"]');
    this.submitOtpButton = page.locator('button:has-text("تایید"), button:has-text("ورود به سامانه")');
    this.userDashboardIndicator = page.locator('.dashboard-container, text="خروج", text="داشبورد"');
  }

  async navigate() {
    await this.page.goto('https://testinvest.sibpay.ir/auth');
  }

  async enterPhoneNumber(phone: string) {
    await this.phoneInput.waitFor({ state: 'visible' });
    await this.phoneInput.fill(phone);
    await this.submitPhoneButton.click();
  }

  async enterOtpAndVerify(otp: string) {
    await this.otpInput.waitFor({ state: 'visible' });
    await this.otpInput.fill(otp);
    // اگر دکمه تایید جداگانه باشد کلیک می‌کنیم، در غیر این صورت ممکن است اتوماتیک سابمیت شود
    if (await this.submitOtpButton.isVisible()) {
      await this.submitOtpButton.click();
    }
  }

  async isLoginSuccessful(): Promise<boolean> {
    try {
      await this.userDashboardIndicator.waitFor({ state: 'visible', timeout: 10000 });
      return true;
    } catch {
      return false;
    }
  }
}
