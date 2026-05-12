const { chromium } = require("playwright");

const CLOUD_ID = "ins_fulofm9lt";
const INSTANCE_ID = "ins-fulofm9lt";
const TOKEN = "sk-openclaw-S_ytwYFltySkyq35lbahIRDR3nbT2CHWm78_xjD4";

async function main() {
  const sessionKey = process.argv[2] || undefined;
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto(`https://openclaw-cloud.phanthy.com/${CLOUD_ID}/chat#token=${TOKEN}`, {
    waitUntil: "domcontentloaded",
    timeout: 120000,
  });
  const result = await page.evaluate(
    async ({ cloudId, instanceId, token, sessionKey }) => {
      const ws = new WebSocket(`wss://${location.host}/${cloudId}`);
      const pending = new Map();
      function send(method, params) {
        const id = crypto.randomUUID();
        ws.send(JSON.stringify({ type: "req", id, method, params }));
        return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
      }
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("timeout")), 45000);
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
          if (msg.type === "event" && msg.event === "connect.challenge") {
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
              clearTimeout(timer);
              resolve();
            } catch (e) {
              clearTimeout(timer);
              reject(e);
            }
          }
        });
      });
      const sessions = await send("sessions.list", {});
      const history = sessionKey ? await send("chat.history", { sessionKey, limit: 200 }).catch((e) => ({ error: String(e) })) : null;
      ws.close();
      return { sessions, history };
    },
    { cloudId: CLOUD_ID, instanceId: INSTANCE_ID, token: TOKEN, sessionKey }
  );
  console.log(JSON.stringify(result, null, 2));
  await browser.close();
}

main().catch((err) => {
  console.error(err.stack || err);
  process.exit(1);
});
