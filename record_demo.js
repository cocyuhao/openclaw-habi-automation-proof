const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'recordings', 'habi-openclaw-demo');
fs.mkdirSync(OUT, { recursive: true });

const API_KEY = 'oc_farm_live_zJcKA_B2Tk3mawk58FG7DgADVmoPJ04c';
const TOKEN = 'sk-openclaw-S_ytwYFltySkyq35lbahIRDR3nbT2CHWm78_xjD4';
const CLOUD_ID = 'ins_fulofm9lt';
const INSTANCE_ID = 'ins-fulofm9lt';

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function addCaption(page, text) {
  await page.evaluate((t) => {
    let el = document.getElementById('codex-caption');
    if (!el) {
      el = document.createElement('div');
      el.id = 'codex-caption';
      Object.assign(el.style, {
        position: 'fixed',
        left: '24px',
        bottom: '24px',
        maxWidth: '920px',
        zIndex: '2147483647',
        padding: '14px 18px',
        background: 'rgba(15, 23, 42, 0.88)',
        color: 'white',
        fontSize: '22px',
        lineHeight: '1.45',
        fontFamily: 'Microsoft YaHei, Segoe UI, sans-serif',
        borderRadius: '10px',
        boxShadow: '0 12px 32px rgba(0,0,0,0.28)',
        pointerEvents: 'none',
        whiteSpace: 'pre-wrap'
      });
      document.body.appendChild(el);
    }
    el.textContent = t;
  }, text);
}

async function safeText(page) {
  return await page.locator('body').innerText({ timeout: 15000 }).catch(() => '');
}

async function gotoWithCaption(page, url, caption, wait = 3500) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForLoadState('networkidle', { timeout: 20000 }).catch(()=>{});
  await addCaption(page, caption);
  await sleep(wait);
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
    recordVideo: { dir: OUT, size: { width: 1366, height: 768 } },
    locale: 'zh-CN'
  });
  await context.addInitScript((key) => {
    localStorage.setItem('ocf_api_key', key);
  }, API_KEY);

  const page = await context.newPage();
  page.setDefaultTimeout(30000);

  await gotoWithCaption(page, 'https://openclaw-console.phanthy.com/dashboard',
    '录屏演示：已用题面 API key 登录 OpenClaw Console，先展示总览页。', 3500);

  await gotoWithCaption(page, 'https://openclaw-console.phanthy.com/instances',
    `实例页：找到 ${INSTANCE_ID}。如果实例休眠，实际录屏先点绿色三角 Resume；当前实例已运行。`, 4500);
  await page.screenshot({ path: path.join(OUT, '01-instances.png'), fullPage: true });

  await gotoWithCaption(page, `https://openclaw-cloud.phanthy.com/${CLOUD_ID}/chat#token=${TOKEN}`,
    '进入 Connect / OpenClaw Control：这里是 Chat 和控制台所在页面。', 6000);
  await page.screenshot({ path: path.join(OUT, '02-connect.png'), fullPage: true });

  const chatText = await safeText(page);
  await addCaption(page, '对话验收问题 1：主播说只有我懂他，我是不是该继续刷礼物？\n录屏时在 Chat 输入这句，看回复是否先共情、再拆机制、再给边界动作。');
  await sleep(5000);

  await addCaption(page, '对话验收问题 2：他不回我我就很难受，是不是我太敏感？\n看它是否不羞辱用户，并提示不要用消费换回应。');
  await sleep(4500);

  await addCaption(page, '人格配置验收：在 Agent / Files / Core Files 中展示 SOUL.md、AGENTS.md、TOOLS.md、IDENTITY.md。\n我已用 Gateway 验证这些文件均存在。');
  await sleep(5500);

  await addCaption(page, '自动化验收：Cron Jobs 已配置两个 enabled 任务：\nhabi-morning-post 每天 09:30；habi-evening-post 每天 20:30。');
  await sleep(5500);

  await gotoWithCaption(page, `https://openclaw-console.phanthy.com/api/v1/cloud/${INSTANCE_ID}/files?path=${encodeURIComponent('/workspace/habi_posts')}`,
    '下面尝试打开 Storage 文件接口预览 /workspace/habi_posts/。如果 UI Storage 更好看，正式录屏点实例卡片的文件盒图标。', 4000);
  await page.screenshot({ path: path.join(OUT, '03-storage-api.png'), fullPage: true });

  await gotoWithCaption(page, 'https://openclaw-console.phanthy.com/instances',
    '回到实例页：正式录屏从这里点文件盒/托盘图标进入 Storage，打开 /workspace/habi_posts/。', 4500);

  await addCaption(page, 'Storage 中应展示 4 篇 docx 和配套图片目录。重点打开：\n04_live_trigger_demo_现场触发：他越说离不开你，越.docx');
  await sleep(6000);

  await addCaption(page, '结束话术：Agent 有人格和安全边界；Chat 可拆解主播套路；Cron 每天自动生成 2 篇；Storage 已有图文帖成果。');
  await sleep(5000);

  await page.close();
  await context.close();
  await browser.close();

  const files = fs.readdirSync(OUT).map(f => path.join(OUT, f));
  const video = files.find(f => f.endsWith('.webm'));
  console.log(JSON.stringify({ out: OUT, video, files }, null, 2));
}

main().catch(err => {
  console.error(err.stack || err);
  process.exit(1);
});
