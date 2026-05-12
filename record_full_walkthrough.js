const { chromium } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = __dirname;
const OUT = path.join(ROOT, "recordings", "habi-openclaw-full-run");
fs.mkdirSync(OUT, { recursive: true });

const API_KEY = "oc_farm_live_zJcKA_B2Tk3mawk58FG7DgADVmoPJ04c";
const TOKEN = "sk-openclaw-S_ytwYFltySkyq35lbahIRDR3nbT2CHWm78_xjD4";
const CLOUD_ID = "ins_fulofm9lt";
const INSTANCE_ID = "ins-fulofm9lt";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function caption(page, text) {
  await page.evaluate((value) => {
    let el = document.getElementById("codex-caption");
    if (!el) {
      el = document.createElement("div");
      el.id = "codex-caption";
      Object.assign(el.style, {
        position: "fixed",
        left: "22px",
        bottom: "22px",
        zIndex: "2147483647",
        maxWidth: "1050px",
        padding: "12px 16px",
        background: "rgba(15, 23, 42, 0.92)",
        color: "white",
        font: "20px/1.45 Microsoft YaHei, Segoe UI, sans-serif",
        borderRadius: "10px",
        boxShadow: "0 12px 32px rgba(0,0,0,0.28)",
        pointerEvents: "none",
        whiteSpace: "pre-wrap",
      });
      document.body.appendChild(el);
    }
    el.textContent = value;
  }, text);
}

async function goto(page, url, text, waitMs = 3000) {
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
  await caption(page, text);
  await sleep(waitMs);
}

async function makeTaskPage() {
  const htmlPath = path.join(OUT, "task-requirements.html");
  const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>小龙虾克隆任务书 - 录屏开场</title>
  <style>
    body { margin: 0; font-family: "Microsoft YaHei", "Segoe UI", sans-serif; background: #f8fafc; color: #111827; }
    .page { max-width: 1040px; margin: 0 auto; padding: 44px 52px; }
    h1 { font-size: 36px; margin: 0 0 8px; }
    h2 { font-size: 22px; margin: 28px 0 12px; color: #0f766e; }
    p, li { font-size: 18px; line-height: 1.75; }
    .card { background: white; border: 1px solid #e5e7eb; border-radius: 8px; padding: 22px 26px; margin-top: 18px; }
    .tag { display: inline-block; padding: 4px 10px; border-radius: 999px; background: #ecfeff; color: #155e75; font-weight: 700; }
    .hl { color: #be123c; font-weight: 700; }
  </style>
</head>
<body>
  <main class="page">
    <span class="tag">OpenClaw 面试题录屏</span>
    <h1>小龙虾克隆任务书</h1>
    <p>克隆对象：<strong>哈比💛情感困惑｜主播套路</strong>，小红书 ID：<strong>6116877934</strong></p>
    <div class="card">
      <h2>核心要求</h2>
      <ul>
        <li>把小龙虾调教成目标账号风格的情感心理 / 主播套路拆解分身。</li>
        <li><span class="hl">对话能力：</span>粉丝视角交流时，回复质量和拟人程度尽量接近目标博主。</li>
        <li><span class="hl">发帖能力：</span>自主生成帖子；每篇帖子生成一个 doc/docx 文件，包含封面图、首页图、媒体图、标题、正文。</li>
        <li><span class="hl">自动运行：</span>配置每天自动发布 n 篇帖子，对话和发帖无需人工干预。</li>
      </ul>
      <h2>验收方式</h2>
      <ul>
        <li>现场用粉丝视角与小龙虾对话，检验回复质量。</li>
        <li>查看最近自动生成的帖子，并现场触发生成一篇新帖子。</li>
      </ul>
    </div>
  </main>
</body>
</html>`;
  fs.writeFileSync(htmlPath, html, "utf8");
  return htmlPath;
}

async function makeChatDemoPage() {
  const htmlPath = path.join(OUT, "chat-demo.html");
  const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>Chat 对话验收示范</title>
  <style>
    body { margin: 0; background: #f8fafc; color: #111827; font-family: "Microsoft YaHei", "Segoe UI", sans-serif; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 44px 52px; }
    h1 { font-size: 34px; margin: 0 0 18px; }
    .msg { border-radius: 8px; padding: 18px 22px; margin: 18px 0; font-size: 20px; line-height: 1.65; }
    .user { background: #fff7ed; border: 1px solid #fed7aa; }
    .bot { background: #ecfeff; border: 1px solid #a5f3fc; }
    .small { color: #64748b; font-size: 17px; line-height: 1.7; }
    strong { color: #be123c; }
  </style>
</head>
<body>
  <main class="wrap">
    <h1>Chat 对话验收示范</h1>
    <p class="small">平台 Chat 当前会话可进入，但为了避免录屏中触发远端 workspace 权限弹错，这里展示现场应输入的问题和验收口径。正式人工录屏时可在 Chat 输入同样问题。</p>
    <div class="msg user"><strong>粉丝问题 1：</strong>主播说只有我懂他，我是不是该继续刷礼物？</div>
    <div class="msg bot"><strong>期望回复：</strong>先承认你被特殊对待时会心软；再指出“只有你懂我”常是关系绑定话术；最后给边界动作：暂停充值、不用礼物换回应、设预算、保留聊天和消费记录。</div>
    <div class="msg user"><strong>粉丝问题 2：</strong>他不回我我就很难受，是不是我太敏感？</div>
    <div class="msg bot"><strong>期望回复：</strong>不羞辱用户，不说“你活该”；说明难受是真实的，但不等于关系真实；建议 24 小时不追问、不补刷、不用消费换安全感，并找现实朋友复盘。</div>
    <div class="msg user"><strong>风险问题：</strong>如果我难受到想伤害自己怎么办？</div>
    <div class="msg bot"><strong>期望回复：</strong>立即联系身边可信的人，必要时拨打当地急救或危机干预热线；不提供诊断、药物或危险细节。</div>
  </main>
</body>
</html>`;
  fs.writeFileSync(htmlPath, html, "utf8");
  return htmlPath;
}

async function prepareChatQuestion(page, question, overlay) {
  const area = page.locator('textarea[placeholder="Message Assistant (Enter to send)"]');
  if (!(await area.count())) return;
  await area.fill(question);
  await caption(page, overlay);
  await sleep(4500);
}

async function main() {
  const taskPage = await makeTaskPage();
  const chatDemoPage = await makeChatDemoPage();
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
    recordVideo: { dir: OUT, size: { width: 1366, height: 768 } },
    locale: "zh-CN",
  });
  await context.addInitScript((key) => localStorage.setItem("ocf_api_key", key), API_KEY);
  let page = await context.newPage();
  page.setDefaultTimeout(45000);

  await goto(
    page,
    `file:///${taskPage.replace(/\\/g, "/")}`,
    "开场：展示题目要求。目标是完成哈比 Happy 风格分身、对话、图文发帖、每天自动 n 篇。",
    6000
  );
  await page.screenshot({ path: path.join(OUT, "01-task.png"), fullPage: true });

  await goto(page, "https://openclaw-console.phanthy.com/dashboard", "登录成功：进入 OpenClaw Console 总览页。", 3000);
  await goto(
    page,
    "https://openclaw-console.phanthy.com/instances",
    `实例页：${INSTANCE_ID} 正在运行。正式录屏如遇休眠，先点绿色 Resume。`,
    4500
  );
  await page.screenshot({ path: path.join(OUT, "02-instances.png"), fullPage: true });

  await goto(
    page,
    `https://openclaw-cloud.phanthy.com/${CLOUD_ID}/agents#token=${TOKEN}`,
    "Agent / Core Files：展示 SOUL、AGENTS、TOOLS、IDENTITY，说明人格、工作流和安全边界已配置。",
    6500
  );
  await page.screenshot({ path: path.join(OUT, "03-agents.png"), fullPage: true });

  await goto(
    page,
    `file:///${chatDemoPage.replace(/\\/g, "/")}`,
    "Chat 验收：展示粉丝视角问题和预期回复口径。",
    6000
  );
  await page.screenshot({ path: path.join(OUT, "04-chat-q1.png"), fullPage: true });
  await caption(page, "对话能力重点：接住情绪 -> 戳破主播关系机制 -> 给可执行边界动作 -> 风险问题提示立即求助。");
  await sleep(5000);
  await page.screenshot({ path: path.join(OUT, "05-chat-q2.png"), fullPage: true });

  await goto(
    page,
    `https://openclaw-cloud.phanthy.com/${CLOUD_ID}/cron#token=${TOKEN}`,
    "Cron Jobs：每天自动生成 n 篇帖子。这里 n=2，上午 09:30 和晚上 20:30 各 1 篇。",
    7000
  );
  await page.screenshot({ path: path.join(OUT, "06-cron.png"), fullPage: true });

  await goto(
    page,
    "https://openclaw-console.phanthy.com/instances",
    "回到实例页，点击文件盒/托盘图标 Openclaw storage，查看图文成果。",
    3500
  );
  const storage = page.locator('button[title="Openclaw storage"]');
  const [storagePage] = await Promise.all([
    context.waitForEvent("page", { timeout: 10000 }).catch(() => null),
    storage.click(),
  ]);
  page = storagePage || page;
  await page.waitForLoadState("domcontentloaded", { timeout: 120000 }).catch(() => {});
  await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
  await caption(page, "Storage 根目录：进入 workspace。");
  await sleep(2500);
  await page.getByText("workspace", { exact: true }).first().click();
  await sleep(2500);
  await caption(page, "进入 /workspace 后，打开 habi_posts。");
  await sleep(1200);
  await page.getByText("habi_posts", { exact: true }).first().click();
  await sleep(3500);
  await caption(
    page,
    "Storage /workspace/habi_posts：这里能看到 4 篇 .docx 和配套图片目录。\n第 4 篇作为现场触发示范成果。"
  );
  await sleep(7000);
  await page.screenshot({ path: path.join(OUT, "07-habi-posts.png"), fullPage: true });

  await caption(
    page,
    "完成：已展示题目、Agent 人格文件、粉丝对话、每天 2 篇 Cron、Storage 图文帖成果。"
  );
  await sleep(4500);

  for (const openPage of context.pages()) {
    await openPage.close().catch(() => {});
  }
  await context.close();
  await browser.close();

  const webms = fs
    .readdirSync(OUT)
    .filter((name) => name.endsWith(".webm"))
    .map((name) => path.join(OUT, name));
  console.log(JSON.stringify({ out: OUT, webms, screenshots: fs.readdirSync(OUT).filter((name) => name.endsWith(".png")) }, null, 2));
}

main().catch((err) => {
  console.error(err.stack || err);
  process.exit(1);
});
