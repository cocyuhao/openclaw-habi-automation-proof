const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const INSTANCE_ID = "ins-fulofm9lt";
const CLOUD_ID = "ins_fulofm9lt";
const GATEWAY_TOKEN = "sk-openclaw-S_ytwYFltySkyq35lbahIRDR3nbT2CHWm78_xjD4";
const ROOT = __dirname;
const WORKSPACE = path.join(ROOT, "dist", "agent_workspace");

function read(name) {
  return fs.readFileSync(path.join(WORKSPACE, name), "utf8");
}

function prompt(slot) {
  return [
    "You are the Habi Happy OpenClaw persona. Read `.openclaw/workspace/SOUL.md` and `.openclaw/workspace/AGENTS.md` first, then generate one Chinese Xiaohongshu-style image-text post and save it under `/workspace/habi_posts/`.",
    "",
    "Requirements:",
    "- Topic: streamer manipulation, love-bombing, misery-selling, fan burnout, or boundaries. Do not repeat the existing three titles.",
    "- Output format: `.docx` with cover image, home image, all media images, title, and body.",
    "- Keep image assets in the same output folder. The body must include emotional validation, mechanism analysis, practical boundary actions, and a safety boundary.",
    "- Do not claim to be the real blogger. Do not provide diagnosis, medication advice, or therapy.",
    `- Run marker: ${slot}.`,
  ].join("\n");
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  page.setDefaultTimeout(60_000);
  await page.goto(`https://openclaw-cloud.phanthy.com/${CLOUD_ID}/chat#token=${GATEWAY_TOKEN}`, {
    waitUntil: "domcontentloaded",
    timeout: 120_000,
  });

  const result = await page.evaluate(
    async ({ instanceId, cloudId, token, files, prompts }) => {
      function uuid() {
        return crypto.randomUUID();
      }

      const wsUrl = `wss://${location.host}/${cloudId}`;
      const ws = new WebSocket(wsUrl);
      const pending = new Map();

      function send(method, params) {
        const id = uuid();
        ws.send(JSON.stringify({ type: "req", id, method, params }));
        return new Promise((resolve, reject) => {
          pending.set(id, { resolve, reject });
        });
      }

      const events = [];
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("gateway connect timeout")), 45_000);
        ws.addEventListener("open", () => events.push("ws-open"));
        ws.addEventListener("error", () => reject(new Error("gateway websocket error")));
        ws.addEventListener("message", async (ev) => {
          const msg = JSON.parse(String(ev.data));
          if (msg.type === "res") {
            const hit = pending.get(msg.id);
            if (hit) {
              pending.delete(msg.id);
              msg.ok ? hit.resolve(msg.payload) : hit.reject(new Error(JSON.stringify(msg.error)));
            }
            return;
          }
          if (msg.type === "event" && msg.event === "connect.challenge") {
            try {
              const hello = await send("connect", {
                minProtocol: 3,
                maxProtocol: 3,
                client: {
                  id: "openclaw-control-ui",
                  version: "control-ui",
                  platform: "web",
                  mode: "webchat",
                  instanceId,
                },
                role: "operator",
                scopes: [
                  "operator.admin",
                  "operator.read",
                  "operator.write",
                  "operator.approvals",
                  "operator.pairing",
                ],
                auth: { token },
                userAgent: navigator.userAgent,
                locale: navigator.language,
              });
              events.push(`connected:${hello?.auth?.role || "unknown"}`);
              clearTimeout(timer);
              resolve();
            } catch (err) {
              clearTimeout(timer);
              reject(err);
            }
          }
        });
      });

      for (const [name, content] of Object.entries(files)) {
        try {
          await send("agents.files.set", { agentId: "main", name, content });
          events.push(`agent-file:${name}`);
        } catch (err) {
          events.push(`agent-file-skip:${name}:${String(err.message || err).slice(0, 120)}`);
        }
      }

      const initial = await send("cron.list", {
        includeDisabled: true,
        limit: 100,
        offset: 0,
        enabled: "all",
        sortBy: "nextRunAtMs",
        sortDir: "asc",
      });
      let jobs = Array.isArray(initial.jobs) ? initial.jobs : [];

      async function upsertCron({ name, description, expr, message }) {
        const patch = {
          name,
          description,
          agentId: "main",
          sessionKey: `agent:main:cron:${name}`,
          enabled: true,
          deleteAfterRun: false,
          schedule: { kind: "cron", expr, tz: "Asia/Shanghai", staggerMs: 0 },
          sessionTarget: "isolated",
          wakeMode: "now",
          payload: {
            kind: "agentTurn",
            message,
            model: "phanrouter-o/glm-5",
            thinking: "medium",
            timeoutSeconds: 900,
            lightContext: false,
          },
          delivery: { mode: "none" },
          failureAlert: false,
        };
        const existing = jobs.find((job) => job.name === name);
        if (existing) {
          await send("cron.update", { id: existing.id, patch });
          events.push(`cron-update:${name}`);
        } else {
          await send("cron.add", patch);
          events.push(`cron-add:${name}`);
        }
        const latest = await send("cron.list", {
          includeDisabled: true,
          limit: 100,
          offset: 0,
          enabled: "all",
          sortBy: "nextRunAtMs",
          sortDir: "asc",
        });
        jobs = Array.isArray(latest.jobs) ? latest.jobs : [];
      }

      await upsertCron({
        name: "habi-morning-post",
        description: "Daily 09:30 Habi Happy style streamer-manipulation post",
        expr: "30 9 * * *",
        message: prompts.morning,
      });
      await upsertCron({
        name: "habi-evening-post",
        description: "Daily 20:30 Habi Happy style streamer-manipulation post",
        expr: "30 20 * * *",
        message: prompts.evening,
      });

      const status = await send("cron.status", {});
      const final = await send("cron.list", {
        includeDisabled: true,
        limit: 100,
        offset: 0,
        enabled: "all",
        sortBy: "nextRunAtMs",
        sortDir: "asc",
      });
      ws.close(1000, "done");
      return {
        events,
        status,
        jobs: (Array.isArray(final.jobs) ? final.jobs : []).filter((job) =>
          job.name.startsWith("habi-")
        ),
      };
    },
    {
      instanceId: INSTANCE_ID,
      cloudId: CLOUD_ID,
      token: GATEWAY_TOKEN,
      files: {
        "AGENTS.md": [
          read("IDENTITY.md"),
          "\n\n",
          read("SOUL.md"),
          "\n\n",
          read("AGENTS.md"),
          "\n\n",
          read("RECORDING_SCRIPT.md"),
        ].join(""),
      },
      prompts: {
        morning: prompt("morning"),
        evening: prompt("evening"),
      },
    }
  );

  console.log(JSON.stringify(result, null, 2));
  await browser.close();
}

main().catch((err) => {
  console.error(err && err.stack ? err.stack : err);
  process.exit(1);
});
