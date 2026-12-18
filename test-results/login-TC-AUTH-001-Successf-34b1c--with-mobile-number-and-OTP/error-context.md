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
  - text: ۰۱:۴۵
  - img
  - img "سیبان"
- main:
  - heading "کد تایید را وارد کنید" [level=1]
  - paragraph: کد ۶ رقمی پیامک شده را وارد کنید
  - text: کد تایید
  - textbox "کد تایید": "268676"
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
  1  | import { test, expect } from './fixtures/elasticTest';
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
  12 |   // 1. Open the website
  13 |   await loginPage.goto();
  14 | 
  15 |   // 2. Handle onboarding if it is present
  16 |   const hasOnboarding = await onboardingPage.isPresent();
  17 | 
  18 |   if (hasOnboarding) {
  19 |     const choice = await askUserChoiceModal(
  20 |       page,
  21 |       'Select Onboarding Action',
  22 |       [
  23 |         { label: 'Skip (رد کردن)', value: 'skip' },
  24 |         { label: 'Next Slides (ورق زدن با بعدی)', value: 'next' },
  25 |       ],
  26 |     );
  27 | 
  28 |     if (choice === 'skip') {
  29 |       await onboardingPage.skip();
  30 |     } else if (choice === 'next') {
  31 |       await onboardingPage.navigateToEnd();
  32 |     }
  33 |   }
  34 | 
  35 |   // 3. Wait for the login form
  36 |   await loginPage.waitForLoginForm();
  37 | 
  38 |   // 4. Get the mobile number from the tester and submit it
  39 |   const mobile = await askUserModal(
  40 |     page,
  41 |     'Enter Mobile Number',
  42 |     '09xxxxxxxxx',
  43 |   );
  44 |   await loginPage.submitPhone(mobile);
  45 | 
  46 |   // 5. Get the OTP from the tester and submit it
  47 |   const otp = await askUserModal(
  48 |     page,
  49 |     'Enter Received OTP Code',
  50 |     '12345',
  51 |   );
  52 |   await loginPage.submitOtp(otp);
  53 | 
  54 |   // 6. Verify that login succeeded
  55 |   await page.waitForLoadState('networkidle');
> 56 |   await expect(page).not.toHaveURL(/.*\/auth/);
     |                          ^ Error: expect(page).not.toHaveURL(expected) failed
  57 | });
  58 | 
```