import { Page } from '@playwright/test';

/**
 * ایجاد مودال برای دریافت ورودی متنی (شماره موبایل یا کد تایید)
 */
export async function askUserModal(page: Page, title: string, placeholder: string = ''): Promise<string> {
  await page.evaluate(({ modalTitle, inputPlaceholder }) => {
    const existing = document.getElementById('pw-input-modal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'pw-input-modal';
    overlay.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
      background: rgba(0, 0, 0, 0.75); display: flex; align-items: center;
      justify-content: center; z-index: 99999999; font-family: sans-serif;
    `;

    const box = document.createElement('div');
    box.style.cssText = `
      background: #1e1e2d; color: #fff; padding: 24px; border-radius: 12px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.5); width: 340px; text-align: center;
      direction: rtl;
    `;

    const h3 = document.createElement('h3');
    h3.textContent = modalTitle;
    h3.style.cssText = 'margin: 0 0 16px 0; font-size: 16px; color: #fff;';

    const input = document.createElement('input');
    input.id = 'pw-modal-user-input';
    input.type = 'text';
    input.placeholder = inputPlaceholder;
    input.style.cssText = `
      width: 100%; box-sizing: border-box; padding: 10px; border-radius: 6px;
      border: 1px solid #444; background: #2b2b40; color: #fff; font-size: 15px;
      text-align: center; outline: none; margin-bottom: 16px;
    `;

    const btn = document.createElement('button');
    btn.textContent = 'ثبت و ادامه';
    btn.style.cssText = `
      width: 100%; padding: 10px; background: #3b82f6; color: #fff; border: none;
      border-radius: 6px; font-size: 14px; font-weight: bold; cursor: pointer;
    `;

    btn.onclick = () => {
      const val = input.value.trim();
      if (val) {
        overlay.setAttribute('data-value', val);
        overlay.style.display = 'none';
      }
    };

    input.onkeydown = (e) => {
      if (e.key === 'Enter') btn.click();
    };

    box.appendChild(h3);
    box.appendChild(input);
    box.appendChild(btn);
    overlay.appendChild(box);
    document.body.appendChild(overlay);

    setTimeout(() => input.focus(), 100);
  }, { modalTitle: title, inputPlaceholder: placeholder });

  const inputLocator = page.locator('#pw-input-modal');
  await inputLocator.waitFor({ state: 'attached' });

  // صبر می‌کنیم تا کاربر روی دکمه ثبت بزند
  await page.waitForFunction(() => {
    const el = document.getElementById('pw-input-modal');
    return el && el.getAttribute('data-value') !== null;
  }, { timeout: 120000 });

  const result = await page.evaluate(() => {
    const el = document.getElementById('pw-input-modal');
    const val = el ? el.getAttribute('data-value') : '';
    if (el) el.remove();
    return val || '';
  });

  return result;
}

/**
 * ایجاد مودال برای انتخاب بین چند گزینه (مثلاً Skip یا Next برای Onboarding)
 */
export async function askUserChoiceModal(
  page: Page,
  title: string,
  options: { label: string; value: string }[]
): Promise<string> {
  await page.evaluate(({ modalTitle, modalOptions }) => {
    const existing = document.getElementById('pw-choice-modal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'pw-choice-modal';
    overlay.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
      background: rgba(0, 0, 0, 0.75); display: flex; align-items: center;
      justify-content: center; z-index: 99999999; font-family: sans-serif;
    `;

    const box = document.createElement('div');
    box.style.cssText = `
      background: #1e1e2d; color: #fff; padding: 24px; border-radius: 12px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.5); width: 340px; text-align: center;
      direction: rtl;
    `;

    const h3 = document.createElement('h3');
    h3.textContent = modalTitle;
    h3.style.cssText = 'margin: 0 0 16px 0; font-size: 16px; color: #fff;';
    box.appendChild(h3);

    const btnContainer = document.createElement('div');
    btnContainer.style.cssText = 'display: flex; flex-direction: column; gap: 10px;';

    modalOptions.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.textContent = opt.label;
      btn.style.cssText = `
        padding: 10px 14px; background: ${idx === 0 ? '#3b82f6' : '#2b2b40'};
        color: #fff; border: 1px solid #444; border-radius: 6px;
        font-size: 14px; font-weight: bold; cursor: pointer;
      `;
      btn.onclick = () => {
        overlay.setAttribute('data-choice', opt.value);
        overlay.style.display = 'none';
      };
      btnContainer.appendChild(btn);
    });

    box.appendChild(btnContainer);
    overlay.appendChild(box);
    document.body.appendChild(overlay);
  }, { modalTitle: title, modalOptions: options });

  await page.waitForFunction(() => {
    const el = document.getElementById('pw-choice-modal');
    return el && el.getAttribute('data-choice') !== null;
  }, { timeout: 120000 });

  const chosen = await page.evaluate(() => {
    const el = document.getElementById('pw-choice-modal');
    const val = el ? el.getAttribute('data-choice') : '';
    if (el) el.remove();
    return val || '';
  });

  return chosen;
}
