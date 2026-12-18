# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: login.spec.ts >> TC-AUTH-001: Successful login with mobile number and OTP
- Location: tests\login.spec.ts:8:1

# Error details

```
Error: expect(page).not.toHaveURL(expected) failed

Expected pattern: not /.*\/auth/
Received string: "https://testinvest.sibpay.ir/auth"
Timeout: 5000ms

Call log:
  - Expect "not toHaveURL" with timeout 5000ms
    14 × locator resolved to <html lang="fa" dir="rtl">…</html>
       - unexpected value "https://testinvest.sibpay.ir/auth"

```

```yaml
- banner:
  - text: ۰۱:۴۷
  - img
  - img "سیبان"
- main:
  - heading "کد تایید را وارد کنید" [level=1]
  - paragraph: کد ۶ رقمی پیامک شده را وارد کنید
  - text: کد تایید
  - textbox "کد تایید": "301432"
  - text: پیامک شده به شماره ۰۹۱۸۸۰۷۵۷۹۱
- contentinfo:
  - button "ویرایش شماره موبایل" [disabled]
  - text: ۰۹۱۸ ۸۰۷۵۷۹۱
  - button "در حال تایید..." [disabled]
  - paragraph:
    - text: ثبت نام و احراز هویت شما به معنای پذیرش قوانین
    - button "سیبان"
    - text: است.
- region "Notifications alt+T"
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | import { LoginPage } from '../src/pages/LoginPage';
  3  | import { OnboardingPage } from '../src/pages/OnboardingPage';
  4  | import { askUserModal, askUserChoiceModal } from '../src/units/prompt';
  5  | 
  6  | test.setTimeout(120000);
  7  | 
  8  | test('TC-AUTH-001: Successful login with mobile number and OTP', async ({ page }) => {
  9  |   const loginPage = new LoginPage(page);
  10 |   const onboardingPage = new OnboardingPage(page);
  11 | 
  12 |   // 1. ورود به آدرس سایت
  13 |   await loginPage.goto();
  14 | 
  15 |   // 2. مدیریت تعاملی Onboarding در صورت وجود
  16 |   const hasOnboarding = await onboardingPage.isPresent();
  17 |   if (hasOnboarding) {
  18 |     const choice = await askUserChoiceModal(
  19 |       page,
  20 |       'Select Onboarding Action',
  21 |       [
  22 |         { label: 'Skip (رد کردن)', value: 'skip' },
  23 |         { label: 'Next Slides (ورق زدن با بعدی)', value: 'next' }
  24 |       ]
  25 |     );
  26 | 
  27 |     if (choice === 'skip') {
  28 |       await onboardingPage.skip();
  29 |     } else {
  30 |       await onboardingPage.navigateToEnd();
  31 |     }
  32 |   }
  33 | 
  34 |   // 3. اطمینان از قرار گرفتن روی فرم لاگین
  35 |   await loginPage.waitForLoginForm();
  36 | 
  37 |   // 4. دریافت شماره موبایل از تستر و ارسال فرم
  38 |   const mobile = await askUserModal(page, 'Enter Mobile Number', '09xxxxxxxxx');
  39 |   await loginPage.submitPhone(mobile);
  40 | 
  41 |   // 5. دریافت کد OTP از تستر و ارسال فرم
  42 |   const otp = await askUserModal(page, 'Enter Received OTP Code', '12345');
  43 |   await loginPage.submitOtp(otp);
  44 | 
  45 |   // 6. تایید موفقیت‌آمیز بودن ورود
  46 |   await page.waitForLoadState('networkidle');
> 47 |   await expect(page).not.toHaveURL(/.*\/auth/);
     |                          ^ Error: expect(page).not.toHaveURL(expected) failed
  48 | });
  49 | 
```