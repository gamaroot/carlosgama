import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

const [outDir, url, view, ...steps] = process.argv.slice(2);
const edge = process.env.BROWSER || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const extra = (process.env.BROWSER_FLAGS || "").split(" ").filter(Boolean);
const port = 9400 + Math.floor(Math.random() * 400);
mkdirSync(outDir, { recursive: true });
const m = /^(\d+)x(\d+)(?:@([\d.]+))?(m)?$/.exec(view);
const W = +m[1], H = +m[2], dpr = +(m[3] || 1), mobile = !!m[4];
const proc = spawn(edge, [...extra, "--headless=new", "--hide-scrollbars", "--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required", `--remote-debugging-port=${port}`, `--user-data-dir=${resolve(outDir, "..", "prof" + port)}`, "about:blank"], { stdio: "ignore" });
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function version() {
  for (let i = 0; i < 60; i++) {
    try { return await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); }
  }
  throw new Error("browser did not start");
}

function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let seq = 0;
  const pending = new Map();
  const logs = [];
  ws.onmessage = e => {
    const msg = JSON.parse(e.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); return; }
    if (msg.method === "Runtime.exceptionThrown") logs.push("EXC " + (msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text));
    if (msg.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(msg.params.type)) logs.push(msg.params.type.toUpperCase() + " " + msg.params.args.map(a => a.value ?? a.description).join(" "));
    if (msg.method === "Log.entryAdded" && ["error", "warning"].includes(msg.params.entry.level)) logs.push("LOG " + msg.params.entry.text + " " + (msg.params.entry.url || ""));
  };
  const send = (method, params = {}, sessionId) => new Promise(res => {
    const id = ++seq;
    pending.set(id, mm => res(mm.result || mm));
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
  return new Promise(res => (ws.onopen = () => res({ send, logs, close: () => ws.close() })));
}

const v = await version();
const cdp = await connect(v.webSocketDebuggerUrl);
const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
const S = (method, params) => cdp.send(method, params, sessionId);
await S("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: dpr, mobile });
if (mobile) await S("Emulation.setTouchEmulationEnabled", { enabled: true });
if (process.env.RM) await S("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
await S("Page.enable");
await S("Runtime.enable");
await S("Log.enable");
await S("Page.navigate", { url });
for (const step of steps) {
  if (/^w\d+$/.test(step)) await sleep(+step.slice(1));
  else if (step.startsWith("s:")) {
    const shot = await S("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(outDir, step.slice(2) + ".png"), Buffer.from(shot.data, "base64"));
  } else if (step.startsWith("k:")) {
    const key = step.slice(2);
    await S("Input.dispatchKeyEvent", { type: "keyDown", key, code: key });
    await S("Input.dispatchKeyEvent", { type: "keyUp", key, code: key });
  } else if (step.startsWith("e:")) {
    const ev = await S("Runtime.evaluate", { expression: step.slice(2), returnByValue: true, awaitPromise: true });
    console.log("EVAL", JSON.stringify(ev.result ? ev.result.value : ev));
  }
}
console.log(cdp.logs.length ? cdp.logs.join("\n") : "NO_CONSOLE_ERRORS");
await cdp.send("Target.closeTarget", { targetId });
cdp.close();
proc.kill();
process.exit(0);
