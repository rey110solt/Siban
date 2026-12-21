import { chooseMobileFromPhoneBook } from '../src/units/phoneBook';
import { test, expect } from './fixtures/elasticTest';
import { LoginPage } from '../src/pages/LoginPage';
import { OnboardingPage } from '../src/pages/OnboardingPage';
import { askUserModal, askUserChoiceModal } from '../src/units/prompt';

test.setTimeout(120_000);

// تنظیم اختصاصی ابعاد و شبیه‌ساز موبایل شیائومی (Redmi Note 15 Series)
test.use({
  viewport: { width: 393, height: 873 },
  deviceScaleFactor: 2.75,
  isMobile: true,
  hasTouch: true,
  userAgent:
    'Mozilla/5.0 (Linux; Android 14; 23090RA98G Build/UP1A.231005.007) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Mobile Safari/537.36',
});

test('TC-AUTH-001: Successful login with mobile number and OTP', async ({
  page,
}) => {
  const loginPage = new LoginPage(page);
  const onboardingPage = new OnboardingPage(page);

  // 1. ورود به سایت با مرورگر موبایل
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

// 4. انتخاب شماره از دفترچه یا ورود شماره جدید
const mobile = await chooseMobileFromPhoneBook(page);

await loginPage.submitPhone(mobile);



  // 5. دریافت کد OTP از کاربر
  const otp = await askUserModal(
    page,
    'Enter Received OTP Code',
    '12345',
  );

  // 6. آماده‌سازی گوش دادن به پاسخ API لاگین (دریافت توکن به عنوان معیار اصلی موفقیت)
  const tokenResponsePromise = page.waitForResponse(
    async (response) => {
      if (!response.ok()) return false;

      const contentType = response.headers()['content-type'] ?? '';
      if (!contentType.includes('json')) return false;

      try {
        const json = await response.json();
        return json?.isSuccess === true && Boolean(json?.value?.token);
      } catch {
        return false;
      }
    },
    { timeout: 30_000 },
  );

  // 7. ارسال OTP و منتظر ماندن همزمان برای پاسخ معتبر
  await loginPage.submitOtp(otp);
  const tokenResponse = await tokenResponsePromise;

  // 8. بررسی و اعتبارسنجی مقادیر بازگشتی توکن
  const responseBody = await tokenResponse.json();

  expect(responseBody.isSuccess).toBe(true);
  expect(responseBody.code).toBe(0);
  expect(responseBody.value?.token).toBeTruthy();
  expect(responseBody.value?.refreshToken).toBeTruthy();

  console.log('✅ login was successful and token was received.');
});
