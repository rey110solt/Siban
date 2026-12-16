export interface LoginTestData {
  caseId: string;
  scenario: string;
  expectedResult: 'success' | 'invalid_phone' | 'invalid_otp';
}

export const loginTestData: LoginTestData[] = [
  {
    caseId: 'TC-AUTH-001',
    scenario: 'ورود موفق به سامانه با شماره معتبر و کد OTP صحیح',
    expectedResult: 'success',
  },
];
