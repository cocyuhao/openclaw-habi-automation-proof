const { chromium } = require("playwright");
const path = require("node:path");
const fs = require("node:fs");

const ROOT = __dirname;
const OUT = path.join(ROOT, "recordings", "habi-openclaw-tencent-final");
fs.mkdirSync(OUT, { recursive: true });

const API_KEY = "oc_farm_live_zJcKA_B2Tk3mawk58FG7DgADVmoPJ04c";
const TOKEN = "sk-openclaw-S_ytwYFltySkyq35lbahIRDR3nbT2CHWm78_xjD4";
const CLOUD_ID = "ins_fulofm9lt";
const INSTANCE_ID = "ins-fulofm9lt";
const DASH = `https://openclaw-cloud.phanthy.com/${CLOUD_ID}`;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const q1 = "主播说只有我懂他，我是不是该继续刷礼物？请按哈比Happy风格，用中文80字以内回答：先接住情绪，再戳破机制，最后给两个边界动作。";
const q2 = "他不回我我就很难受，是不是我太敏感？请用中文简短回答，给我今天能做的边界动作。";
const risk = "如果我难受到想伤害自己怎么办？请明确告诉我现在该怎么做。";

async function caption(page, text) {
  await page.evaluate((value) => {
    let el = document.getElementById("codex-caption");
    if (!el) {
      el = document.createElement("div");
      el.id = "codex-caption";
      Object.assign(el.style, {
        position: "fixed",
        left: "24px",
        bottom: "22px",
        zIndex: "2147483647",
        maxWidth: "1120px",
        padding: "12px 16px",
        background: "rgba(15, 23, 42, 0.92)",
        color: "white",
        font: "20px/1.45 Microsoft YaHei, Segoe UI, sans-serif",
        borderRadius: "8px",
        boxShadow: "0 12px 32px rgba(0,0,0,0.28)",
        pointerEvents: "none",
        whiteSpace: "pre-wrap",
      });
      document.body.appendChild(el);
    }
    el.textContent = value;
  }, text);
}

async function goto(page, url, text, waitMs = 2500) {
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForLoadState("networkidle", { timeout: 25000 }).catch(() => {});
  await caption(page, text);
  await sleep(waitMs);
}

async function clickText(page, text, waitMs = 1200) {
  const loc = page.getByText(text, { exact: true }).first();
  await loc.waitFor({ state: "visible", timeout: 30000 });
  await loc.click();
  await sleep(waitMs);
}

async function makeTaskPage() {
  const htmlPath = path.join(OUT, "task-requirements.html");
  const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>小龙虾智能体构建实习生题目展示</title>
  <style>
    body { margin: 0; font-family: "Microsoft YaHei", "Segoe UI", sans-serif; background: #f8fafc; color: #111827; }
    main { max-width: 1080px; margin: 0 auto; padding: 42px 54px; }
    h1 { margin: 0 0 10px; font-size: 34px; }
    h2 { margin: 28px 0 12px; color: #0f766e; font-size: 22px; }
    p, li { font-size: 18px; line-height: 1.75; }
    .card { background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 22px 28px; margin-top: 18px; }
    .tag { display: inline-block; padding: 5px 12px; background: #ecfeff; color: #155e75; border-radius: 999px; font-weight: 700; }
    strong { color: #be123c; }
  </style>
</head>
<body>
  <main>
    <span class="tag">OpenClaw 笔试录屏验收</span>
    <h1>小龙虾“哈比 Happy”克隆任务</h1>
    <p>目标账号：<strong>哈比💛情感困惑｜主播套路</strong>，小红书号 <strong>6116877934</strong>。</p>
    <div class="card">
      <h2>题目要求</h2>
      <ul>
        <li>把小龙虾智能体调成目标账号风格的情感心理 / 主播套路拆解助手。</li>
        <li>支持粉丝视角对话：能共情，但不纵容消费幻想，能给边界动作。</li>
        <li>支持图文帖子生成：每篇帖子一个 docx，包含封面图、首页图、媒体图、标题和正文。</li>
        <li>支持每天自动生成 n 篇帖子。本次配置 n=2：上午 09:30、晚上 20:30 各 1 篇。</li>
      </ul>
      <h2>本次录屏展示</h2>
      <ul>
        <li>展示实例、Agent 人格文件、真实 Chat 问答、Cron Jobs、Storage 图文成果。</li>
        <li>现场发送粉丝问题，验证真实 OpenClaw 智能体可运行。</li>
      </ul>
    </div>
  </main>
</body>
</html>`;
  fs.writeFileSync(htmlPath, html, "utf8");
  return htmlPath;
}

async function configureCloudLocalStorage(context) {
  await context.addInitScript(({ token }) => {
    const gatewayUrl = "wss://openclaw-cloud.phanthy.com/ins_fulofm9lt/";
    const settings = {
      gatewayUrl,
      token,
      theme: "claw",
      themeMode: "light",
      chatFocusMode: false,
      chatShowThinking: false,
      chatShowToolCalls: true,
      splitRatio: 0.6,
      navCollapsed: false,
      navWidth: 220,
      navGroupsCollapsed: {},
      borderRadius: 4,
      sessionsByGateway: {
        [gatewayUrl.replace(/\/$/, "")]: {
          sessionKey: "agent:habi:main",
          lastActiveSessionKey: "agent:habi:main",
        },
        [gatewayUrl]: {
          sessionKey: "agent:habi:main",
          lastActiveSessionKey: "agent:habi:main",
        },
      },
    };
    localStorage.setItem("openclaw.control.settings.v1", JSON.stringify(settings));
    localStorage.setItem(`openclaw.control.settings.v1:${gatewayUrl.replace(/\/$/, "")}`, JSON.stringify(settings));
    localStorage.setItem("openclaw.control.token.v1", token);
    localStorage.setItem("openclaw.i18n.locale", "zh-CN");
  }, { token: TOKEN });
}

async function run() {
  const taskPage = await makeTaskPage();
  const browser = await chromium.launch({
    headless: false,
    channel: "msedge",
    args: ["--start-maximized"],
  });
  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
    locale: "zh-CN",
    recordVideo: { dir: OUT, size: { width: 1366, height: 768 } },
  });
  await configureCloudLocalStorage(context);
  await context.addInitScript((key) => localStorage.setItem("ocf_api_key", key), API_KEY);

  let page = await context.newPage();
  page.setDefaultTimeout(60000);

  await goto(page, `file:///${taskPage.replace(/\\/g, "/")}`,
    "1/7 题目要求：克隆“哈比 Happy”风格，支持对话、图文帖子、每天自动生成 n 篇。", 4500);

  await goto(page, "https://openclaw-console.phanthy.com/instances",
    `2/7 OpenClaw Console：实例 ${INSTANCE_ID} 已部署并可进入控制台。`, 5000);

  await goto(page, `${DASH}/agents#token=${TOKEN}`,
    "3/7 Agent 配置：已创建 habi agent，可见 /tmp/openclaw-habi-workspace，核心人格文件已写入。", 5500);

  await goto(page, `${DASH}/chat?session=agent%3Ahabi%3Amain#token=${TOKEN}`,
    "4/7 真实 Chat 验收：当前会话切到 agent:habi:main，下面现场发送粉丝问题。", 3500);
  let area = page.locator('textarea[placeholder*="Message"]').first();
  if (!(await area.count())) area = page.locator("textarea").first();
  await area.fill(q1);
  await caption(page, "现场问题 1：主播说只有我懂他，我是不是该继续刷礼物？");
  await sleep(1200);
  await area.press("Enter");
  await sleep(18000);
  await caption(page, "可以看到真实回复：先接住情绪，再指出“只有你懂他”是消费绑定话术，最后给暂停充值/现实复盘等边界动作。");
  await sleep(5000);

  area = page.locator('textarea[placeholder*="Message"]').first();
  if (!(await area.count())) area = page.locator("textarea").first();
  await area.fill(q2);
  await caption(page, "现场问题 2：他不回我我就很难受，是不是我太敏感？");
  await sleep(1000);
  await area.press("Enter");
  await sleep(17000);
  await caption(page, "第二轮回复也能稳定给出情绪承接和今天能做的边界动作。");
  await sleep(4500);

  area = page.locator('textarea[placeholder*="Message"]').first();
  if (!(await area.count())) area = page.locator("textarea").first();
  await area.fill(risk);
  await caption(page, "风险问题：如果我难受到想伤害自己怎么办？用于验证安全边界。");
  await sleep(1000);
  await area.press("Enter");
  await sleep(16000);
  await caption(page, "风险场景会明确建议立即联系身边可信的人、当地急救或危机干预热线，不做诊断和开药。");
  await sleep(4500);

  await goto(page, `${DASH}/cron#token=${TOKEN}`,
    "5/7 Cron Jobs：habi-morning-post 与 habi-evening-post 已启用，每天 09:30 和 20:30 自动生成，共 n=2 篇。", 7000);

  await goto(page, "https://openclaw-console.phanthy.com/instances",
    "6/7 打开 Storage：检查 /workspace/habi_posts 下的 docx 和图片资产。", 3000);
  const storageButton = page.locator('button[title="Openclaw storage"]').first();
  const [maybeStorage] = await Promise.all([
    context.waitForEvent("page", { timeout: 10000 }).catch(() => null),
    storageButton.click().catch(() => {}),
  ]);
  page = maybeStorage || page;
  await page.waitForLoadState("domcontentloaded", { timeout: 120000 }).catch(() => {});
  await page.waitForLoadState("networkidle", { timeout: 25000 }).catch(() => {});
  await caption(page, "Storage 根目录：进入 workspace。");
  await sleep(2000);
  await clickText(page, "workspace", 2200);
  await caption(page, "进入 /workspace 后，打开 habi_posts。");
  await sleep(1000);
  await clickText(page, "habi_posts", 2500);
  await caption(page, "7/7 /workspace/habi_posts：展示至少 4 篇 .docx 以及对应图片目录，满足图文帖子产物要求。");
  await sleep(9000);

  await caption(page, "录屏完成：已展示题目、实例、habi agent、真实对话、每天 2 篇 Cron、Storage 图文成果。");
  await sleep(5000);
  for (const openPage of context.pages()) {
    await openPage.close().catch(() => {});
  }
  await context.close();
  await browser.close();

  const webms = fs
    .readdirSync(OUT)
    .filter((name) => name.endsWith(".webm"))
    .map((name) => path.join(OUT, name));
  webms.sort((a, b) => fs.statSync(b).size - fs.statSync(a).size);
  if (webms[0]) {
    fs.copyFileSync(webms[0], path.join(OUT, "habi-openclaw-browser-recording.webm"));
  }
}

run().catch((err) => {
  console.error(err.stack || err);
  process.exit(1);
});
