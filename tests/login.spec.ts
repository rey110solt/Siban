import { test, expect } from '@playwright/test';
import { LoginPage } from '../src/pages/LoginPage';
import { OnboardingPage } from '../src/pages/OnboardingPage';
import { askUserModal, askUserChoiceModal } from '../src/units/prompt';

test.setTimeout(120000);

test('TC-AUTH-001: Successful login with mobile number and OTP', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const onboardingPage = new OnboardingPage(page);

  // 1. ورود به آدرس سایت
  await loginPage.goto();

  // 2. مدیریت تعاملی Onboarding در صورت وجود
  const hasOnboarding = await onboardingPage.isPresent();
  if (hasOnboarding) {
    const choice = await askUserChoiceModal(
      page,
      'Select Onboarding Action',
      [
        { label: 'Skip (رد کردن)', value: 'skip' },
        { label: 'Next Slides (ورق زدن با بعدی)', value: 'next' }
      ]
    );

    if (choice === 'skip') {
      await onboardingPage.skip();
    } else {
      await onboardingPage.navigateToEnd();
    }
  }

  // 3. اطمینان از قرار گرفتن روی فرم لاگین
  await loginPage.waitForLoginForm();

  // 4. دریافت شماره موبایل از تستر و ارسال فرم
  const mobile = await askUserModal(page, 'Enter Mobile Number', '09xxxxxxxxx');
  await loginPage.submitPhone(mobile);

  // 5. دریافت کد OTP از تستر و ارسال فرم
  const otp = await askUserModal(page, 'Enter Received OTP Code', '12345');
  await loginPage.submitOtp(otp);

  // 6. تایید موفقیت‌آمیز بودن ورود
  await page.waitForLoadState('networkidle');
  await expect(page).not.toHaveURL(/.*\/auth/);
});
