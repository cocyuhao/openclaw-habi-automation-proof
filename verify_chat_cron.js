const { chromium } = require("playwright");

const CLOUD_ID = "ins_fulofm9lt";
const INSTANCE_ID = "ins-fulofm9lt";
const TOKEN = "sk-openclaw-S_ytwYFltySkyq35lbahIRDR3nbT2CHWm78_xjD4";

async function main() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  page.setDefaultTimeout(90_000);
  await page.goto(`https://openclaw-cloud.phanthy.com/${CLOUD_ID}/chat#token=${TOKEN}`, {
    waitUntil: "domcontentloaded",
    timeout: 120_000,
  });

  const result = await page.evaluate(
    async ({ cloudId, instanceId, token }) => {
      const ws = new WebSocket(`wss://${location.host}/${cloudId}`);
      const pending = new Map();
      const events = [];
      let connected = false;
      function send(method, params) {
        const id = crypto.randomUUID();
        ws.send(JSON.stringify({ type: "req", id, method, params }));
        return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
      }
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("connect timeout")), 45_000);
        ws.addEventListener("error", () => reject(new Error("ws error")));
        ws.addEventListener("message", async (ev) => {
          const msg = JSON.parse(String(ev.data));
          if (msg.type === "res") {
            const p = pending.get(msg.id);
            if (p) {
              pending.delete(msg.id);
              msg.ok ? p.resolve(msg.payload) : p.reject(new Error(JSON.stringify(msg.error)));
            }
            return;
          }
          if (msg.type === "event") {
            events.push(msg);
            if (msg.event === "connect.challenge") {
              try {
                await send("connect", {
                  minProtocol: 3,
                  maxProtocol: 3,
                  client: { id: "openclaw-control-ui", version: "control-ui", platform: "web", mode: "webchat", instanceId },
                  role: "operator",
                  scopes: ["operator.admin", "operator.read", "operator.write", "operator.approvals", "operator.pairing"],
                  auth: { token },
                  userAgent: navigator.userAgent,
                  locale: navigator.language,
                });
                connected = true;
                clearTimeout(timer);
                resolve();
              } catch (e) {
                clearTimeout(timer);
                reject(e);
              }
            }
          }
        });
      });

      const cron = await send("cron.list", {
        includeDisabled: true,
        limit: 100,
        offset: 0,
        enabled: "all",
        sortBy: "nextRunAtMs",
        sortDir: "asc",
      });
      const status = await send("cron.status", {});
      const testPrompt = [
        "请按你当前的哈比 Happy 小龙虾分身设定回答：",
        "粉丝问：主播说只有我懂他，我是不是该继续刷礼物？",
        "要求用中文，先接住情绪，再拆解机制，最后给三个今天能做的边界动作。不要超过 260 字。",
      ].join("\n");
      const sessionKey = `agent:main:verification:${Date.now()}`;
      const startedAt = Date.now();
      await send("chat.send", {
        sessionKey,
        message: testPrompt,
        deliver: false,
        idempotencyKey: crypto.randomUUID(),
      });

      let reply = "";
      const deadline = Date.now() + 120_000;
      while (Date.now() < deadline && !reply) {
        await new Promise((resolve) => setTimeout(resolve, 3000));
        const history = await send("chat.history", { sessionKey, limit: 200 }).catch(() => null);
        const messages = Array.isArray(history?.messages) ? history.messages : Array.isArray(history?.entries) ? history.entries : [];
        const assistant = messages
          .filter((m) => (m.role === "assistant" || m.type === "assistant") && (m.text || m.content || m.message))
          .slice(-1)[0];
        if (assistant) reply = String(assistant.text || assistant.content || assistant.message || "");
      }
      ws.close();
      return {
        connected,
        status,
        cronJobs: (Array.isArray(cron.jobs) ? cron.jobs : []).filter((job) => job.name.startsWith("habi-")),
        verificationSession: sessionKey,
        reply,
        elapsedMs: Date.now() - startedAt,
      };
    },
    { cloudId: CLOUD_ID, instanceId: INSTANCE_ID, token: TOKEN }
  );

  console.log(JSON.stringify(result, null, 2));
  await browser.close();
}

main().catch((err) => {
  console.error(err.stack || err);
  process.exit(1);
});
