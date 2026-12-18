import { test, expect } from './fixtures/elasticTest';
import { LoginPage } from '../src/pages/LoginPage';
import { OnboardingPage } from '../src/pages/OnboardingPage';
import { askUserModal, askUserChoiceModal } from '../src/units/prompt';

test.setTimeout(120000);

test('TC-AUTH-001: Successful login with mobile number and OTP', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const onboardingPage = new OnboardingPage(page);

  // 1. Open the website
  await loginPage.goto();

  // 2. Handle onboarding if it is present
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

  // 3. Wait for the login form
  await loginPage.waitForLoginForm();

  // 4. Get the mobile number from the tester and submit it
  const mobile = await askUserModal(
    page,
    'Enter Mobile Number',
    '09xxxxxxxxx',
  );
  await loginPage.submitPhone(mobile);

  // 5. Get the OTP from the tester and submit it
  const otp = await askUserModal(
    page,
    'Enter Received OTP Code',
    '12345',
  );
  await loginPage.submitOtp(otp);

  // 6. Verify that login succeeded
  await page.waitForLoadState('networkidle');
  await expect(page).not.toHaveURL(/.*\/auth/);
});
