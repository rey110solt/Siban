import { test, expect } from './fixtures/elasticTest';
import { LoginPage } from '../src/pages/LoginPage';
import { OnboardingPage } from '../src/pages/OnboardingPage';
import { askUserModal, askUserChoiceModal } from '../src/units/prompt';

test.setTimeout(120_000);

test('TC-AUTH-001: Successful login with mobile number and OTP', async ({
  page,
}) => {
  const loginPage = new LoginPage(page);
  const onboardingPage = new OnboardingPage(page);

  // 1. ورود به سایت
  await loginPage.goto();

  // 2. مدیریت Onboarding در صورت وجود
  const hasOnboarding = await onboardingPage.isPresent();

  if (hasOnboarding) {
    const choice = await askUserChoiceModal(
      page,
      'Select Onboarding Action',
      [
        { label: 'Skip (رد کردن)', value: 'skip' },
        { label: 'Next Slides (ورق زدن با بعدی)', value: 'next' },
      ],
    );

    if (choice === 'skip') {
      await onboardingPage.skip();
    } else if (choice === 'next') {
      await onboardingPage.navigateToEnd();
    }
  }

  // 3. انتظار برای لود فرم لاگین
  await loginPage.waitForLoginForm();

  // 4. دریافت شماره موبایل و ارسال آن
  const mobile = await askUserModal(
    page,
    'Enter Mobile Number',
    '09xxxxxxxxx',
  );
  await loginPage.submitPhone(mobile);

  // 5. دریافت کد OTP از کاربر
  const otp = await askUserModal(
    page,
    'Enter Received OTP Code',
    '12345',
  );

  // 6. تعیین معیار موفقیت: دریافت توکن از ریسپانس API (به جای بررسی URL)
  const tokenResponsePromise = page.waitForResponse(
    async (response) => {
      // فقط به درخواست‌های POST/PUT مربوط به تأیید لاگین با کد 200 گوش می‌دهیم
      if (!response.ok()) return false;

      const contentType = response.headers()['content-type'] ?? '';
      if (!contentType.includes('json')) return false;

      try {
        const json = await response.json();
        // چک می‌کنیم آیا ساختار پاسخ حاوی توکن و isSuccess است یا خیر
        return (
          json?.isSuccess === true &&
          Boolean(json?.value?.token)
        );
      } catch {
        return false;
      }
    },
    { timeout: 30_000 },
  );

  // ارسال OTP و همزمان منتظر ماندن برای دریافت ریسپانس توکن
  await loginPage.submitOtp(otp);
  const tokenResponse = await tokenResponsePromise;

  // بررسی دقیق آبجکت دریافتی
  const responseBody = await tokenResponse.json();

  expect(responseBody.isSuccess).toBe(true);
  expect(responseBody.code).toBe(0);
  expect(responseBody.value?.token).toBeTruthy();
  expect(responseBody.value?.refreshToken).toBeTruthy();

  console.log('✅ login was successful and token was received.');
});
