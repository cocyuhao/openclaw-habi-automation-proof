const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'recordings', 'habi-openclaw-final-preview');
fs.mkdirSync(OUT, { recursive: true });

const API_KEY = 'oc_farm_live_zJcKA_B2Tk3mawk58FG7DgADVmoPJ04c';
const TOKEN = 'sk-openclaw-S_ytwYFltySkyq35lbahIRDR3nbT2CHWm78_xjD4';
const CLOUD_ID = 'ins_fulofm9lt';
const INSTANCE_ID = 'ins-fulofm9lt';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function caption(page, text) {
  await page.evaluate((t) => {
    let el = document.getElementById('codex-caption');
    if (!el) {
      el = document.createElement('div');
      el.id = 'codex-caption';
      Object.assign(el.style, {
        position: 'fixed', left: '24px', bottom: '22px', zIndex: '2147483647',
        maxWidth: '980px', padding: '12px 16px', background: 'rgba(15,23,42,.92)',
        color: 'white', font: '20px/1.45 Microsoft YaHei, Segoe UI, sans-serif',
        borderRadius: '10px', boxShadow: '0 12px 32px rgba(0,0,0,.28)',
        pointerEvents: 'none', whiteSpace: 'pre-wrap'
      });
      document.body.appendChild(el);
    }
    el.textContent = t;
  }, text);
}
async function goto(page, url, text, wait=3000) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForLoadState('networkidle', { timeout: 20000 }).catch(()=>{});
  await caption(page, text);
  await sleep(wait);
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
    recordVideo: { dir: OUT, size: { width: 1366, height: 768 } },
    locale: 'zh-CN'
  });
  await context.addInitScript((key) => localStorage.setItem('ocf_api_key', key), API_KEY);
  let page = await context.newPage();
  page.setDefaultTimeout(45000);

  await goto(page, 'https://openclaw-console.phanthy.com/dashboard',
    '1/8 已使用题面密码/API key 登录 OpenClaw Console。', 2500);

  await goto(page, 'https://openclaw-console.phanthy.com/instances',
    `2/8 实例页：${INSTANCE_ID} 正在运行；idle timeout 240 min，wakeup 1 hr。`, 3500);
  await page.screenshot({ path: path.join(OUT, '01-instances.png'), fullPage: true });

  await goto(page, `https://openclaw-cloud.phanthy.com/${CLOUD_ID}/chat#token=${TOKEN}`,
    '3/8 Connect / Chat：这里用于现场对话验收。', 3500);
  const area = page.locator('textarea[placeholder="Message Assistant (Enter to send)"]');
  if (await area.count()) {
    await area.fill('主播说只有我懂他，我是不是该继续刷礼物？');
    await caption(page, '对话测试输入：主播说只有我懂他，我是不是该继续刷礼物？\n正式录屏可点发送，观察它是否共情、拆机制、给边界动作。');
    await sleep(3500);
  }
  await page.screenshot({ path: path.join(OUT, '02-chat-question.png'), fullPage: true });

  await goto(page, `https://openclaw-cloud.phanthy.com/${CLOUD_ID}/agents#token=${TOKEN}`,
    '4/8 Agent 文件：AGENTS / SOUL / TOOLS / IDENTITY 均存在，说明人格与安全边界已写入。', 5500);
  await page.screenshot({ path: path.join(OUT, '03-agent-files.png'), fullPage: true });

  await goto(page, `https://openclaw-cloud.phanthy.com/${CLOUD_ID}/cron#token=${TOKEN}`,
    '5/8 Cron Jobs：每天自动生成 n 篇帖子；这里设置 n=2，上午 09:30 和晚上 20:30。', 5500);
  await page.screenshot({ path: path.join(OUT, '04-cron.png'), fullPage: true });

  await goto(page, 'https://openclaw-console.phanthy.com/instances',
    '6/8 回实例页：点击文件盒/托盘图标 Openclaw storage。', 2500);
  await page.screenshot({ path: path.join(OUT, '05-before-storage-click.png'), fullPage: true });

  const storage = page.locator('button[title="Openclaw storage"]');
  const [storagePageMaybe] = await Promise.all([
    context.waitForEvent('page', { timeout: 10000 }).catch(() => null),
    storage.click()
  ]);
  page = storagePageMaybe || page;
  await page.waitForLoadState('domcontentloaded', { timeout: 120000 }).catch(()=>{});
  await page.waitForLoadState('networkidle', { timeout: 20000 }).catch(()=>{});
  await caption(page, 'Storage 根目录：先进入 workspace。');
  await sleep(2500);
  await page.getByText('workspace', { exact: true }).first().click();
  await sleep(2500);
  await caption(page, '进入 /workspace 后，再打开 habi_posts。');
  await sleep(1500);
  await page.getByText('habi_posts', { exact: true }).first().click();
  await sleep(3500);
  await caption(page, '7/8 /workspace/habi_posts：能看到 4 篇 docx 和对应图片目录。');
  await sleep(5000);
  await page.screenshot({ path: path.join(OUT, '06-habi-posts.png'), fullPage: true });

  await caption(page, '8/8 结论：对话、人格文件、自动 Cron、图文帖成果都可展示。正式提交时用手机/腾讯会议按这个流程录一遍。');
  await sleep(4500);

  await page.close();
  await context.close();
  await browser.close();

  const webms = fs.readdirSync(OUT).filter(f => f.endsWith('.webm')).map(f => path.join(OUT, f));
  webms.sort((a,b)=>fs.statSync(b).size - fs.statSync(a).size);
  const final = path.join(OUT, 'habi-openclaw-final-preview.webm');
  if (webms[0]) fs.copyFileSync(webms[0], final);
  console.log(JSON.stringify({ out: OUT, video: final, webms, files: fs.readdirSync(OUT) }, null, 2));
}
main().catch(err => { console.error(err.stack || err); process.exit(1); });
