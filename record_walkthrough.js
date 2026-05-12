const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'recordings', 'habi-openclaw-walkthrough');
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
        position: 'fixed', left: '22px', bottom: '22px', zIndex: '2147483647',
        maxWidth: '980px', padding: '12px 16px', background: 'rgba(17,24,39,.90)',
        color: '#fff', font: '20px/1.45 Microsoft YaHei, Segoe UI, sans-serif',
        borderRadius: '10px', boxShadow: '0 12px 30px rgba(0,0,0,.28)',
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
  const page = await context.newPage();
  page.setDefaultTimeout(45000);

  await goto(page, 'https://openclaw-console.phanthy.com/dashboard',
    '1/7 登录成功：这里是 OpenClaw Console 总览页。', 2500);

  await goto(page, 'https://openclaw-console.phanthy.com/instances',
    `2/7 实例页：${INSTANCE_ID} 正在运行。正式录屏如果看到休眠，先点绿色 Resume。`, 3500);
  await page.screenshot({ path: path.join(OUT, '01-instances.png'), fullPage: true });

  const connect = page.locator('a[title="Connect openclaw"]');
  if (await connect.count()) {
    await caption(page, '点击钥匙/链路图标 Connect，进入 OpenClaw Control。');
    await sleep(1200);
    const [cloud] = await Promise.all([
      context.waitForEvent('page', { timeout: 10000 }).catch(() => null),
      connect.click()
    ]);
    const cpage = cloud || page;
    await cpage.waitForLoadState('domcontentloaded', { timeout: 120000 }).catch(()=>{});
    await cpage.waitForLoadState('networkidle', { timeout: 20000 }).catch(()=>{});
    await caption(cpage, '3/7 Chat 页面：这里输入题目里的对话测试问题。');
    await sleep(3000);
    await cpage.screenshot({ path: path.join(OUT, '02-chat.png'), fullPage: true });

    const area = cpage.locator('textarea[placeholder="Message Assistant (Enter to send)"]');
    if (await area.count()) {
      await area.fill('主播说只有我懂他，我是不是该继续刷礼物？');
      await caption(cpage, '对话测试：输入“主播说只有我懂他，我是不是该继续刷礼物？”\n正式录屏按 Enter 或点发送，看它共情、拆套路、给边界动作。');
      await sleep(2500);
      // 不实际发送太久等待，避免视频卡在生成；正式录屏可发送。
    }

    await goto(cpage, `https://openclaw-cloud.phanthy.com/${CLOUD_ID}/agents#token=${TOKEN}`,
      '4/7 Agent 文件：Core Files 中 AGENTS、SOUL、TOOLS、IDENTITY 都已存在。', 4500);
    await cpage.screenshot({ path: path.join(OUT, '03-agents-files.png'), fullPage: true });

    await goto(cpage, `https://openclaw-cloud.phanthy.com/${CLOUD_ID}/cron#token=${TOKEN}`,
      '5/7 定时任务：Cron Jobs 用于每天自动生成 n 篇帖子；这里配置为每天 2 篇。', 4500);
    await cpage.screenshot({ path: path.join(OUT, '04-cron.png'), fullPage: true });
  }

  await page.bringToFront();
  await goto(page, 'https://openclaw-console.phanthy.com/instances',
    '6/7 回到实例页，点击文件盒/托盘图标 Openclaw storage。', 2500);
  const storage = page.locator('button[title="Openclaw storage"]');
  let spage = page;
  if (await storage.count()) {
    const [newStorage] = await Promise.all([
      context.waitForEvent('page', { timeout: 10000 }).catch(() => null),
      storage.click()
    ]);
    spage = newStorage || page;
    await spage.waitForLoadState('domcontentloaded', { timeout: 120000 }).catch(()=>{});
    await spage.waitForLoadState('networkidle', { timeout: 20000 }).catch(()=>{});
    await caption(spage, 'Storage 根目录：先点 workspace，再进入 habi_posts。');
    await sleep(2500);
    await spage.screenshot({ path: path.join(OUT, '05-storage-root.png'), fullPage: true });

    await goto(spage, `https://openclaw-console.phanthy.com/${INSTANCE_ID}/pan?path=${encodeURIComponent('/workspace/habi_posts')}`,
      '7/7 /workspace/habi_posts：这里展示 4 篇 docx 和配套图片目录，打开第 4 篇作为现场触发示范。', 6000);
    await spage.screenshot({ path: path.join(OUT, '06-habi-posts.png'), fullPage: true });
  }

  await caption(spage, '结束：人格文件、对话测试、Cron 自动化、Storage 图文成果都已展示。正式提交建议用手机或腾讯会议重新录一版。');
  await sleep(4500);

  for (const p of context.pages()) await p.close().catch(()=>{});
  await context.close();
  await browser.close();

  const webm = fs.readdirSync(OUT).find(f => f.endsWith('.webm'));
  if (webm) fs.copyFileSync(path.join(OUT, webm), path.join(OUT, 'habi-openclaw-walkthrough.webm'));
  console.log(JSON.stringify({ out: OUT, video: path.join(OUT, 'habi-openclaw-walkthrough.webm'), files: fs.readdirSync(OUT) }, null, 2));
}

main().catch(err => { console.error(err.stack || err); process.exit(1); });
