const { chromium } = require('playwright');
const fs = require('node:fs');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  const token = 'oc_farm_live_zJcKA_B2Tk3mawk58FG7DgADVmoPJ04c';
  await page.goto('https://openclaw-console.phanthy.com/login', { waitUntil: 'domcontentloaded', timeout: 120000 });
  if (await page.locator('input[placeholder^="oc_farm_live_"]').count()) {
    await page.locator('input[placeholder^="oc_farm_live_"]').fill(token);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.waitForURL('**/instances', { timeout: 120000 }).catch(async () => {
      await page.waitForURL('**/dashboard', { timeout: 120000 });
    });
  }
  await page.goto('https://openclaw-console.phanthy.com/instances', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.screenshot({ path: 'C:/Users/Yy199/Desktop/mianshiti/openclaw_habi_delivery/instances-page.png', fullPage: true });
  const titles = await page.locator('button[title], a[title]').evaluateAll(nodes => nodes.map(n => ({ tag: n.tagName, title: n.getAttribute('title'), text: n.textContent.trim() })));
  const statusText = await page.locator('text=休眠中').count().catch(() => 0);
  const cardText = await page.locator('body').innerText();
  fs.writeFileSync('C:/Users/Yy199/Desktop/mianshiti/openclaw_habi_delivery/instances-inspect.json', JSON.stringify({ titles, statusText, cardText }, null, 2), 'utf8');
  await browser.close();
})();
