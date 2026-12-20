import {
  test as base,
  expect,
  type Response,
  type Request,
} from '@playwright/test';

type ApiLog = {
  timestamp: string;
  testTitle: string;
  url: string;
  method: string;
  status: number;
  ok: boolean;
  resourceType: string;
  contentType: string | null;
  requestPayload?: unknown;
  body?: unknown;
  bodyError?: string;
};

type TestLogFixture = {
  apiLogs: ApiLog[];
};

const elasticUrl = (
  process.env.ELASTIC_URL ?? 'http://localhost:9200'
).replace(/\/+$/, '');

const elasticIndex = process.env.ELASTIC_INDEX ?? 'playwright-api';

function redact(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(redact);
  }

  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {};

    for (const [key, child] of Object.entries(value)) {
      if (
        /authorization|cookie|password|passwd|token|otp|mobile|phone|secret/i.test(
          key,
        )
      ) {
        result[key] = '[REDACTED]';
      } else {
        result[key] = redact(child);
      }
    }

    return result;
  }

  if (typeof value === 'string') {
    return value.length > 10_000
      ? `${value.slice(0, 10_000)}...[truncated]`
      : value;
  }

  return value;
}

function parseRequestPayload(request: Request): unknown {
  const postData = request.postData();
  if (!postData) {
    return null;
  }

  try {
    return redact(JSON.parse(postData));
  } catch {
    return redact(postData);
  }
}

async function readResponseBody(response: Response): Promise<{
  body?: unknown;
  bodyError?: string;
}> {
  const contentType = response.headers()['content-type'] ?? '';

  // خواندن فقط برای پاسخ‌های متنی، JSON و XML (رد کردن تصاویر، فونت‌ها و باینری)
  if (
    !contentType.includes('json') &&
    !contentType.includes('text') &&
    !contentType.includes('xml')
  ) {
    return {};
  }

  try {
    const text = await response.text();

    if (!text) {
      return { body: null };
    }

    try {
      return { body: redact(JSON.parse(text)) };
    } catch {
      return { body: redact(text) };
    }
  } catch (error) {
    return {
      bodyError: error instanceof Error ? error.message : String(error),
    };
  }
}

async function sendToElastic(document: Record<string, unknown>): Promise<void> {
  const response = await fetch(
    `${elasticUrl}/${encodeURIComponent(elasticIndex)}/_doc`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(document),
      signal: AbortSignal.timeout(10_000),
    },
  );

  const responseText = await response.text();

  if (!response.ok) {
    throw new Error(
      `Elasticsearch returned HTTP ${response.status}: ${responseText}`,
    );
  }

  console.log(
    `[Elasticsearch] Indexed document in "${elasticIndex}": ${responseText}`,
  );
}

export const test = base.extend<TestLogFixture>({
  apiLogs: [
    async ({ page }, use, testInfo) => {
      const apiLogs: ApiLog[] = [];
      const pendingBodies: Promise<void>[] = [];

      page.on('response', (response) => {
        const request = response.request();
        const resourceType = request.resourceType();
        const url = response.url();

        // فیلتر فقط برای درخواست‌های وب‌سرویسی (fetch و xhr)
        if (resourceType !== 'fetch' && resourceType !== 'xhr') {
          return;
        }

        if (url.startsWith('data:') || url.startsWith('blob:')) {
          return;
        }

        // استخراج و ماسک کردن Payload ارسالی
        const requestPayload = parseRequestPayload(request);

        const task = (async () => {
          const bodyResult = await readResponseBody(response);

          apiLogs.push({
            timestamp: new Date().toISOString(),
            testTitle: testInfo.title,
            url,
            method: request.method(),
            status: response.status(),
            ok: response.ok(),
            resourceType,
            contentType: response.headers()['content-type'] ?? null,
            requestPayload, // <--- فیلد جدید: پی‌لود ریکوئست
            ...bodyResult,  // <--- بادی ریسپانس
          });
        })();

        pendingBodies.push(task);
      });

      // اجرای تست
      await use(apiLogs);

      // انتظار تا کامل خوانده شدن بادی‌ها
      await Promise.allSettled(pendingBodies);

      const summary = {
        '@timestamp': new Date().toISOString(),
        event: {
          dataset: 'playwright.test',
          kind: 'event',
        },
        test: {
          title: testInfo.title,
          file: testInfo.file,
          status: testInfo.status,
          expectedStatus: testInfo.expectedStatus,
          durationMs: testInfo.duration,
          apiResponseCount: apiLogs.length,
        },
        apiResponses: apiLogs,
        service: {
          name: 'playwright',
        },
      };

      await sendToElastic(summary);
    },
    { auto: true },
  ],
});

export { expect };
