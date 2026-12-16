# 🎭 Playwright Automation Framework with Elasticsearch Integration

This project is an end-to-end (E2E) test automation framework built on **Playwright** and **TypeScript**. It is integrated directly with **Elasticsearch (ELK Stack)** to enable real-time monitoring and analysis of test results.

---

## 🚀 Key Features

- **Language & Framework:** TypeScript + Playwright Test Engine
- **Design Pattern:** Page Object Model (POM)
- **Elastic Integration:** Real-time transmission of test metadata, execution duration, status (Pass/Fail), errors, and screenshots to Elasticsearch.
- **Analytics Dashboard:** Data preparation for building Kibana dashboards (managing flaky tests, tracking failure trends, and monitoring scenario execution speed).
- **CI/CD Support:** Compatible with Dockerized pipelines, GitLab CI, and GitHub Actions.

## 📋 Test Case Management

To ensure a clear separation of responsibilities, a dedicated test case documentation file is created for each **page**, **complex component**, or **user flow** within the `docs/test-cases/` directory, with corresponding automation scripts implemented for each.

### Test Case Definition Format (Standard Template)
Example documentation found in `docs/test-cases/transfer-test-cases.md`:

| ID | Scenario Title / Test Case | Scenario Type | Priority | Automation Status | Corresponding Script |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-TRF-001` | Successful intra-bank fund transfer with a valid account number | Happy Path | High | Automated | `transfer.spec.ts` |
| `TC-TRF-002` | Insufficient funds error during fund transfer submission | Negative | High | Automated | `transfer.spec.ts` |
| `TC-TRF-003` | Validation of the amount field (invalid characters / negative values) | Validation | Medium | Automated | `transfer.spec.ts` |
| `TC-TRF-004` | System behavior during a Paya/Satna service outage | Edge Case | Low | Manual / Mocked | `transfer-paya.spec.ts` |

---

### Linking Test Cases with Playwright Code and Elasticsearch

To ensure that the execution status of each test case can be tracked directly in Kibana dashboards using its unique identifier (`test_case_id`), all tests are implemented in Playwright with standardized metadata and descriptions:
```typescript
import { test, expect } from '@playwright/test';
import { TransferPage } from '../../pages/TransferPage';

test.describe('ماژول انتقال وجه - سناریوهای سپرده به سپرده', () => {

  test('TC-TRF-001: انتقال وجه موفق با اطلاعات صحیح', {
tag: ['@smoke', '@transfer', '@p0'],
  }, async ({ page }) => {
// افزودن مشخصات تست‌کیس به ریپورت الاستیک
test.info().annotations.push(
{ type: 'test_case_id', description: 'TC-TRF-001' },
{ type: 'page', description: 'TransferPage' },
{ type: 'severity', description: 'Critical' }
);

const transferPage = new TransferPage(page);
await transferPage.navigate();
await transferPage.fillTransferForm('12345678', '500000');
await transferPage.submitTransfer();

await expect(transferPage.successReceipt).toBeVisible();
  });

  test('TC-TRF-002: بررسی خطای موجودی ناکافی', {
tag: ['@regression', '@transfer'],
  }, async ({ page }) => {
test.info().annotations.push(
{ type: 'test_case_id', description: 'TC-TRF-002' },
{ type: 'page', description: 'TransferPage' },
{ type: 'severity', description: 'High' }
);

const transferPage = new TransferPage(page);
await transferPage.navigate();
await transferPage.fillTransferForm('12345678', '999999999999');
await transferPage.submitTransfer();

await expect(transferPage.errorMessage).toHaveText('موجودی حساب کافی نمی‌باشد');
  });

});
---

## 📂 ساختار پروژه
```text
├── .env.example                # نمونه متغیرهای محیطی
├── playwright.config.ts        # کانفیگ اصلی پلی‌رایت و ریپورترها
├── package.json
├── tsconfig.json
├── src/
│   ├── pages/                  # کلاس‌های Page Object Model
│   ├── tests/                  # فایل‌های تست اسکریپت (.spec.ts)
│   ├── utils/                  # توابع کمکی و ابزارها
│   └── reporters/              # کاستوم ریپورتر برای Elasticsearch
│       └── elastic-reporter.ts
└── results/                    # لاگ‌ها، ویدیوها و اسکرین‌شات‌های محلی


playwright-automation/
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
├── playwright.config.ts
├── README.md
│
├── docs/
│   └── test-cases/
│       ├── auth-test-cases.md
│       ├── dashboard-test-cases.md
│       └── transfer-test-cases.md
│
├── test-data/
│   ├── README.md
│   ├── auth/
│   │   └── login.data.ts
│   └── transfer/
│       └── transfer.data.ts
│
├── src/
│   ├── pages/
│   │   ├── LoginPage.ts
│   │   ├── DashboardPage.ts
│   │   └── TransferPage.ts
│   │
│   ├── tests/
│   │   ├── auth/
│   │   │   └── login.spec.ts
│   │   ├── dashboard/
│   │   │   └── dashboard.spec.ts
│   │   └── transfer/
│   │       ├── transfer-internal.spec.ts
│   │       └── transfer-paya.spec.ts
│   │
│   ├── fixtures/
│   │   └── test.fixture.ts
│   │
│   ├── reporters/
│   │   └── elastic-reporter.ts
│   │
│   ├── utils/
│   │   ├── env.ts
│   │   └── data-masker.ts
│   │
│   └── types/
│       └── test-data.types.ts
│
└── test-results/                 # خروجی‌های محلی Playwright؛ در Git ثبت نمی‌شود
    ├── .last-run.json
    └── ...
