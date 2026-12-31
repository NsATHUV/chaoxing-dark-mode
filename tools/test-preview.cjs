// 可选的 Edge 集成测试，需安装 playwright-core。页面内容全部由本地提供。
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright-core');

const extension = path.resolve(__dirname, '..');
const course = 'https://mooc.chaoxing.com/course';

async function colors(page, previous) {
  const frames = [page.mainFrame(), page.frame({ url: course })];
  return Promise.all(frames.map(async (frame, i) => {
    const result = await frame.waitForFunction(before => {
      const style = getComputedStyle(document.querySelector('p'));
      const row = [style.backgroundColor, style.color, style.borderTopColor];
      return row.every((color, j) => color !== before?.[j]) && row;
    }, previous?.[i]);
    return result.jsonValue();
  }));
}

async function test() {
  const context = await chromium.launchPersistentContext('', {
    channel: 'msedge',
    headless: true,
    args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`]
  });
  try {
    context.setDefaultTimeout(5000);
    const worker = context.serviceWorkers()[0] || await context.waitForEvent('serviceworker');
    const popup = context.pages()[0];
    const page = await context.newPage();
    await context.route('https://*.chaoxing.com/**', route => route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><style>p{background:#e0e7ff;color:#26355b;border:1px solid #abc}</style><p>Lesson</p>' +
        (route.request().url() === course ? '' : `<iframe src="${course}"></iframe>`)
    }));
    await page.goto('https://i.chaoxing.com/');
    await page.bringToFront();
    await popup.goto(new URL('popup/popup.html', worker.url()).href);
    await popup.locator('#status.tone-ok').waitFor();
    let previous = await colors(page);
    for (const [id, value] of [['brightness', 70], ['contrast', 80]]) {
      await popup.locator('#' + id).evaluate((input, value) => {
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        // 在慢速机器上也隔离掉 400ms 后的自动保存，只测预览消息。
        clearTimeout(saveTimer);
      }, value);
      previous = await colors(page, previous);
      // 仅触发 input，确认变色发生在自动保存或松手之前。
      const stored = await popup.evaluate(() => chrome.storage.sync.get('cxDarkSettings'));
      assert.deepEqual(stored, {}, id + ' preview must precede storage changes');
    }
    await popup.locator('#contrast').dispatchEvent('change');
    await popup.getByText('已自动保存').waitFor();
    await page.reload();
    assert.deepEqual(await colors(page), previous);
    console.log('PASS live colors in main page and iframe, persistence after reload');
  } finally {
    await context.close();
  }
}

test().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
