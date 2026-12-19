#!/usr/bin/env node
import { createServer, request, Agent } from "node:http";
import { spawn, execFile } from "node:child_process";
import { readdir, readFile, unlink, stat, mkdir, writeFile, realpath } from "node:fs/promises";
import { existsSync, watch as watchSync, readFileSync } from "node:fs";
import { join, extname } from "node:path";
import { promisify } from "node:util";
import crypto from "node:crypto";
import net from "node:net";

const exec = promisify(execFile);

// ─── CONFIGURATION ─────────────────────────────────────────────────────────
const PORT = parseInt(process.env.PORT) || 3000;
const ROOT = process.cwd();
const PUBLIC_DIR = join(ROOT, 'public');
const GIT_SECRET = process.env.GIT_SECRET;
const AUTONOMOUS_GIT = Boolean(GIT_SECRET);
// Marks commits spawned by the kernel itself (breathing, sleep, heal, seed)
// so git hooks can tell autonomic memory apart from human/agent deploys.
const AUTONOMIC_GIT_ENV = { ...process.env, GIT_FOREST_AUTONOMIC: '1' };
const TRUST_PROXY = process.env.TRUST_PROXY === '1';
const GIT_BACKUP_URL = process.env.GIT_BACKUP_URL;
const RELOAD_TOKEN = process.env.RELOAD_TOKEN || crypto.randomBytes(16).toString('hex');
const USER_STATE_FILE = join(ROOT, 'users.json');

const envInt = (key, fallback) => {
  const val = parseInt(process.env[`FOREST_${key}`], 10);
  return Number.isFinite(val) ? val : fallback;
};

const PROXY_TIMEOUT_MS = envInt('PROXY_TIMEOUT_MS', 0);   // upstream component timeout (0 = off)
const COMPONENT_SIGKILL_MS = envInt('COMPONENT_SIGKILL_MS', 0); // SIGKILL old component after grace (0 = off)

const RATE_LIMIT_MAX = envInt('RATE_LIMIT_MAX', 5);
const RATE_LIMIT_WINDOW_MS = envInt('RATE_LIMIT_WINDOW_MS', 60000);
const RATE_LIMIT_CLEANUP_MS = envInt('RATE_LIMIT_CLEANUP_MS', 60000);
const COMPONENT_BOOT_TIMEOUT_MS = envInt('COMPONENT_BOOT_TIMEOUT_MS', 15000);
const COMPONENT_RESTART_DELAY_MS = envInt('COMPONENT_RESTART_DELAY_MS', 3000);
const COMPONENT_CLEANUP_DELAY_MS = envInt('COMPONENT_CLEANUP_DELAY_MS', 5000);
const PROXY_MAX_SOCKETS = envInt('PROXY_MAX_SOCKETS', 128);
const BACKUP_INITIAL_DELAY_MS = envInt('BACKUP_INITIAL_DELAY_MS', 10000);
const BACKUP_INTERVAL_MS = envInt('BACKUP_INTERVAL_MS', 300000);
const SHUTDOWN_TIMEOUT_MS = envInt('SHUTDOWN_TIMEOUT_MS', 5000);
const AUTH_SECRET = process.env.AUTH_SECRET || crypto.randomBytes(32).toString('hex');
const COOKIE_NAME = process.env.AUTH_COOKIE_NAME || 'forest_session';
const MAX_AGE_DAYS = envInt('AUTH_MAX_AGE_DAYS', 90);
const RENEWAL_WINDOW_DAYS = envInt('AUTH_RENEWAL_WINDOW_DAYS', 30);
const COOKIE_RE = new RegExp(`(?:^|;\\s*)${COOKIE_NAME.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}=([^;]+)`);

// Origins allowed to embed this site in a frame (CSP frame-ancestors).
// Space-separated; override with FRAME_ANCESTORS env var.
const FRAME_ANCESTOR_ORIGINS = (process.env.FRAME_ANCESTORS ||
  "'self' http://localhost:* https://localhost:*")
  .split(/\s+/).filter(Boolean);

// ─── BREATHING CONFIGURATION ───────────────────────────────────────────────
const BREATH_MS = envInt('BREATH_MS', 20 * 1000);
const SLEEP_AFTER_MS = envInt('SLEEP_AFTER_MS', 2 * 60 * 1000);
const DEEP_SLEEP_AFTER_MS = envInt('DEEP_SLEEP_AFTER_MS', 10 * 60 * 1000);

// ─── GIT HTTP BACKEND DISCOVERY ────────────────────────────────────────────
function discoverGitBackend() {
  if (process.env.GIT_HTTP_BACKEND) return process.env.GIT_HTTP_BACKEND;
  const paths = [
    '/usr/libexec/git-core/git-http-backend',
    '/usr/local/libexec/git-core/git-http-backend',
    '/opt/homebrew/libexec/git-core/git-http-backend',
    '/Library/Developer/CommandLineTools/usr/libexec/git-core/git-http-backend',
    '/usr/lib/git-core/git-http-backend',
  ];
  return paths.find(existsSync) || paths[0];
}

const GIT_HTTP_BACKEND = discoverGitBackend();

// ─── STATE ──────────────────────────────────────────────────────────────────
const MIME = { ".html": "text/html", ".css": "text/css", ".js": "application/javascript", ".json": "application/json", ".md": "text/markdown", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".ico": "image/x-icon" };
const proxyAgent = new Agent({ keepAlive: true, maxSockets: PROXY_MAX_SOCKETS });
const components = new Map();
const deviceUserMap = new Map();
let isReloading = false;
const startTime = Date.now();

// ─── BREATHING STATE ────────────────────────────────────────────────────────
let lastActivity = Date.now();
let sleepState = 'awake';
let breathCount = 0;
let commitCount = 0;

// ─── AUTONOMIC GIT MANAGEMENT (BREATHING) ──────────────────────────────────
let breathRunning = false;
function startBreathing() {
  setInterval(async () => {
    if (breathRunning) return; // re-entrancy guard: a slow breath must not overlap the next tick
    breathRunning = true;
    const quiet = Date.now() - lastActivity;

    try {
      const { stdout: dirty } = await exec('git', ['status', '--porcelain'], { cwd: ROOT });

      if (dirty.trim()) {
        sleepState = 'awake';
        lastActivity = Date.now();
        breathCount++;

        await exec('git', ['add', '-A'], { cwd: ROOT });
        const { stdout: staged } = await exec('git', ['diff', '--staged', '--name-only'], { cwd: ROOT });
        const files = staged.trim().split('\n').filter(Boolean);
        if (files.length === 0) return;

        const message = describeBreath(files);
        await exec('git', ['commit', '-m', message], { cwd: ROOT, env: AUTONOMIC_GIT_ENV });
        commitCount++;
        console.log(`[breath] 🌬️ ${message}`);
      }
      else if (quiet > DEEP_SLEEP_AFTER_MS && sleepState !== 'deep') {
        sleepState = 'deep';
        await introspect(true);
      }
      else if (quiet > SLEEP_AFTER_MS && sleepState === 'awake') {
        sleepState = 'sleeping';
        await introspect(false);
      }
    } catch (err) {
      console.error('[breath] Error:', err.message);
    } finally {
      breathRunning = false;
    }
  }, BREATH_MS);
}

function describeBreath(files) {
  const users = new Set();
  const changedComponents = new Set();
  const codeChanges = [];
  const knowledgeChanges = [];

  for (const f of files) {
    const parts = f.split('/');
    if (parts[0] === 'users' && parts.length >= 2) {
      users.add(parts[1]);
      if (parts.length >= 3 && parts[2] !== 'index.md') {
        changedComponents.add(parts[2].replace('.md', ''));
      }
    } else if (parts.length >= 2 && parts[1] === 'index.js') {
      codeChanges.push(parts[0]);
    } else if (parts[0] !== 'public' && parts[0] !== '.gitignore' && parts[0] !== 'index.js') {
      knowledgeChanges.push(parts[0]);
    }
  }

  const segments = [];
  if (codeChanges.length > 0) segments.push(`deploy ${codeChanges.join('+')}`);
  if (knowledgeChanges.length > 0) segments.push(`${knowledgeChanges.join('+')} knowledge`);
  if (users.size > 0) {
    const compList = [...changedComponents].join('+');
    if (users.size === 1) segments.push(`user ${[...users][0]}${compList ? ` ${compList}` : ''}`);
    else segments.push(`${users.size} users${compList ? ` ${compList}` : ''}`);
  }

  if (segments.length === 0) return `update ${files.length} file(s)`;
  return segments.join(' · ');
}

async function introspect(isDeep) {
  const active = [...components.keys()].join(', ') || 'none';
  const uptimeMin = Math.floor((Date.now() - startTime) / 60000);
  const state = isDeep ? '🌑 Deep sleep' : '😴 Sleep';

  console.log(`[introspect] ${state} | Uptime: ${uptimeMin}m | Breaths: ${breathCount} | Commits: ${commitCount} | Components: ${active}`);

  try {
    const { stdout } = await exec('git', ['status', '--porcelain'], { cwd: ROOT });
    if (stdout.trim()) {
      await exec('git', ['add', '-A'], { cwd: ROOT });
      await exec('git', ['commit', '-m', 'chore: sleep consolidation'], { cwd: ROOT, env: AUTONOMIC_GIT_ENV });
      console.log('[introspect] 🧹 Consolidated orphaned changes');
    }
  } catch { }

  await exec('git', ['gc', '--auto'], { cwd: ROOT }).catch(() => { });
  if (GIT_BACKUP_URL) await syncToBackup();

  if (isDeep) {
    await exec('git', ['reflog', 'expire', '--expire=30.days.ago', '--all'], { cwd: ROOT }).catch(() => { });
    await exec('git', ['repack', '-a', '-d'], { cwd: ROOT }).catch(() => { });
    console.log('[introspect] 🧹 Deep maintenance complete');
  }

  for (const [name, c] of components) {
    const up = Math.floor((Date.now() - c.startTime) / 60000);
    console.log(`[introspect]   /${name}: ${up}m`);
  }
}

// ─── SECURITY UTILITIES ────────────────────────────────────────────────────
function timingSafeEqual(a, b) {
  const bufA = Buffer.from(String(a)), bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// Hash both sides first so timingSafeEqual never throws on length mismatch —
// a wrong-length token used to 500 instead of comparing cleanly.
function secretEq(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function isValidInternalToken(token) {
  return !!token && (secretEq(token, RELOAD_TOKEN) || (!!GIT_SECRET && secretEq(token, GIT_SECRET)));
}

const authBuckets = new Map();
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of authBuckets) {
    if (now > entry.resetAt) authBuckets.delete(ip);
  }
}, RATE_LIMIT_CLEANUP_MS).unref();

function isRateLimited(ip) {
  const entry = authBuckets.get(ip);
  return entry && Date.now() <= entry.resetAt && entry.count >= RATE_LIMIT_MAX;
}

function recordFailedAuth(ip) {
  const now = Date.now();
  const entry = authBuckets.get(ip);
  if (!entry || now > entry.resetAt) {
    if (authBuckets.size > 10000) authBuckets.delete(authBuckets.keys().next().value);
    authBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  } else {
    entry.count++;
  }
}

function getClientIp(req) {
  if (TRUST_PROXY) {
    const forwarded = req.headers['x-forwarded-for'];
    if (forwarded) {
      const hops = forwarded.split(',').map(s => s.trim()).filter(Boolean);
      if (hops.length) {
        // Rightmost hop — the entry appended by your own proxy, not the
        // client-controllable first entry.
        return hops[hops.length - 1];
      }
    }
  }
  return req.socket.remoteAddress;
}

function addSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', `frame-ancestors ${FRAME_ANCESTOR_ORIGINS.join(' ')}`);
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}

// ─── IDENTITY KERNEL (FIP) ──────────────────────────────────────────────────
function signDevice(deviceId, issuedAt) {
  return crypto.createHmac('sha256', AUTH_SECRET)
    .update(`${deviceId}.${issuedAt}`)
    .digest('hex');
}

function processIdentity(req, res) {
  const cookieMatch = req.headers.cookie?.match(COOKIE_RE);
  const token = cookieMatch ? cookieMatch[1] : null;

  let deviceId = null;
  let issuedAt = Date.now();
  let needsRenewal = false;

  if (token) {
    const parts = token.split('.');
    if (parts.length === 3) {
      const [dId, iAt, sig] = parts;
      const expectedSig = signDevice(dId, iAt);
      const sigBuffer = Buffer.from(sig, 'utf8');
      const expectedSigBuffer = Buffer.from(expectedSig, 'utf8');

      if (timingSafeEqual(sigBuffer, expectedSigBuffer)) {
        const tokenIssuedAt = Number(iAt);
        const ageMs = Date.now() - tokenIssuedAt;
        if (Number.isSafeInteger(tokenIssuedAt) && ageMs >= 0 && ageMs <= MAX_AGE_DAYS * 24 * 60 * 60 * 1000) {
          deviceId = dId;
          issuedAt = tokenIssuedAt;
          if (ageMs > (MAX_AGE_DAYS - RENEWAL_WINDOW_DAYS) * 24 * 60 * 60 * 1000) {
            needsRenewal = true;
            issuedAt = Date.now();
          }
        }
      }
    }
  }

  if (!deviceId) {
    deviceId = crypto.randomBytes(16).toString('hex');
    issuedAt = Date.now();
    needsRenewal = true;
  }

  if (needsRenewal) {
    const newToken = `${deviceId}.${issuedAt}.${signDevice(deviceId, issuedAt)}`;
    const isSecure = req.socket.encrypted || req.headers['x-forwarded-proto'] === 'https';
    const maxAgeSeconds = MAX_AGE_DAYS * 24 * 60 * 60;

    res && res.setHeader('Set-Cookie',
      `${COOKIE_NAME}=${newToken}; HttpOnly; ${isSecure ? 'Secure; ' : ''}SameSite=Lax; Path=/; Max-Age=${maxAgeSeconds}`
    );
  }

  req.forestDeviceId = deviceId;
}

// Identity headers the kernel injects toward components. Single source for
// both the HTTP proxy and the WebSocket upgrade path.
function identityHeaders(req) {
  const headers = {};
  if (req.forestDeviceId) headers['x-forest-device-id'] = req.forestDeviceId;
  const userId = deviceUserMap.get(req.forestDeviceId);
  if (userId) headers['x-forest-user-id'] = userId;
  return headers;
}

// ─── DEVICE-USER MAP (File-based with fs.watch) ─────────────────────────────
function loadDeviceMap() {
  try {
    if (!existsSync(USER_STATE_FILE)) {
      deviceUserMap.clear();
      return;
    }
    const raw = readFileSync(USER_STATE_FILE, 'utf8');
    const data = JSON.parse(raw);
    deviceUserMap.clear();
    for (const [k, v] of Object.entries(data)) {
      deviceUserMap.set(k, v);
    }
    console.log(`[identity] 🗺️ Loaded ${deviceUserMap.size} device mappings`);
  } catch (err) {
    console.warn('[identity] users.json reload failed, keeping existing map:', err.message);
  }
}

function watchDeviceMap() {
  try {
    loadDeviceMap(); // Load once at boot
    watchSync(ROOT, { persistent: false }, (eventType, filename) => {
      if (filename === 'users.json') {
        setTimeout(loadDeviceMap, 100);
      }
    });
    console.log('[identity] 👁️  Watching users.json for changes');
  } catch (err) {
    console.error('[identity] Watch failed:', err.message);
  }
}

// ─── SOCKET READINESS DETECTION (exponential backoff, 15s default) ─────────
async function waitForSocket(socketPath, timeout = COMPONENT_BOOT_TIMEOUT_MS) {
  const start = Date.now();
  let delay = 50;

  while (Date.now() - start < timeout) {
    if (existsSync(socketPath)) {
      const connected = await new Promise((resolve) => {
        const sock = net.connect({ path: socketPath });
        sock.on('connect', () => { sock.end(); resolve(true); });
        sock.on('error', () => resolve(false));
        setTimeout(() => { sock.destroy(); resolve(false); }, 1000);
      });
      if (connected) return true;
    }
    await new Promise(r => setTimeout(r, delay));
    delay = Math.min(delay * 2, 1000);
  }

  return false;
}

// ─── COMPONENT LIFECYCLE ───────────────────────────────────────────────────
async function swapComponent(name) {
  const oldComponent = components.get(name);
  const socketPath = `/tmp/forest-${name}-${Date.now()}.sock`;
  const scriptPath = join(ROOT, name, "index.js");

  await unlink(socketPath).catch(() => { });
  console.log(`[sync] 🌱 Starting /${name}...`);

  const runtime = process.env.FOREST_NODE_BIN || process.execPath || "node";
  const newProc = spawn(runtime, [scriptPath], {
    env: {
      ...process.env,
      SOCKET_PATH: socketPath,
      COMPONENT_NAME: name,
      COMPONENT_DIR: join(ROOT, name),
      FOREST_CORE_PORT: PORT
    },
    stdio: ['ignore', 'inherit', 'inherit']
  });

  // Track exit for crash detection
  let exited = false;
  newProc.on("exit", (code) => {
    exited = true;
    if (code !== 0 && code !== null && components.get(name)?.proc === newProc) {
      console.log(`[error] /${name} crashed with code ${code}. Restarting in 3s...`);
      components.delete(name);
      setTimeout(() => swapComponent(name), COMPONENT_RESTART_DELAY_MS);
    }
  });

  // Wait for socket to appear and accept connections
  const ready = await waitForSocket(socketPath);

  if (!ready) {
    const reason = exited ? 'process exited early' : `timed out after ${COMPONENT_BOOT_TIMEOUT_MS / 1000}s`;
    console.log(`[sync] ❌ /${name} failed to start: ${reason}`);
    if (!exited) newProc.kill("SIGKILL");
    return;
  }

  components.set(name, { socketPath, proc: newProc, startTime: Date.now() });
  console.log(`[sync] 🔄 Swapped router for /${name}`);

  if (oldComponent) {
    oldComponent.proc.kill("SIGTERM");
    setTimeout(() => unlink(oldComponent.socketPath).catch(() => { }), COMPONENT_CLEANUP_DELAY_MS);
    if (COMPONENT_SIGKILL_MS > 0) {
      setTimeout(() => { try { oldComponent.proc.kill("SIGKILL"); } catch { } }, COMPONENT_SIGKILL_MS);
    }
  }
}

function killComponent(name) {
  const component = components.get(name);
  if (component) {
    component.proc.kill("SIGTERM");
    setTimeout(() => unlink(component.socketPath).catch(() => { }), COMPONENT_CLEANUP_DELAY_MS);
  }
}

// ─── STATIC FILE SERVER ────────────────────────────────────────────────────
let publicRealPath; // resolved once — realpath(PUBLIC_DIR) per request was waste
async function getPublicRealPath() {
  return publicRealPath ??= await realpath(PUBLIC_DIR);
}

async function serveStatic(req, res, url) {
  let decoded;
  try {
    decoded = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400);
    return res.end("Bad Request");
  }
  // Reject traversal segments after decoding — catches ..%2f, %2e%2e%2f, etc.
  const segments = decoded.split('/').filter(Boolean);
  if (segments.some(s => s === '..' || s === '.' || s.includes('\\'))) {
    res.writeHead(403);
    return res.end("Forbidden");
  }
  const safePath = segments.join('/');
  const filePath = join(PUBLIC_DIR, safePath);

  // Boundary check with trailing separator — no prefix-sibling bypass
  if (filePath !== PUBLIC_DIR && !filePath.startsWith(PUBLIC_DIR + '/')) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  const relPath = filePath.slice(PUBLIC_DIR.length);
  const blockedNames = ['.git', '.env', '.env.local', '.env.production', '.DS_Store'];
  const parts = relPath.split('/');
  if (parts.some(p => blockedNames.includes(p))) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  try {
    const stats = await stat(filePath);
    let finalPath = filePath;
    if (stats.isDirectory()) {
      finalPath = join(filePath, 'index.html');
    }
    const realFile = await realpath(finalPath);
    const realRoot = await getPublicRealPath();
    if (realFile !== realRoot && !realFile.startsWith(realRoot + '/')) {
      res.writeHead(403);
      return res.end("Forbidden");
    }
    finalPath = realFile;
    const content = await readFile(finalPath);
    const type = MIME[extname(finalPath)] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": `${type}; charset=utf-8` });
    res.end(content);
  } catch {
    if (url.pathname === '/' || url.pathname === '/index.html') {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(`<!DOCTYPE html><html><body style="font-family:system-ui;max-width:600px;margin:4rem auto;text-align:center;color:#1a1a1a;">
        <h1>🌲 git-forest is running!</h1>
        <p>Your forest is alive, but the canopy is empty.</p>
        <p>Create a <code>public/index.html</code> file to build your frontend, or add a folder with an <code>index.js</code> to create a backend component.</p>
        <hr style="margin:2rem 0;border:none;border-top:1px solid #e5e7eb;">
        <p style="color:#6b7280;font-size:0.9rem;">Active Components: <strong>${components.size}</strong></p>
        <ul style="list-style:none;padding:0;">${[...components.keys()].map(c => `<li><a href="/${c}" style="color:#2563eb;">/${c}</a></li>`).join('') || '<li style="color:#9ca3af;">None yet. Create a directory with an index.js to start.</li>'}</ul>
      </body></html>`);
    }
    res.writeHead(404);
    res.end("Not Found");
  }
}

// ─── GIT HTTP BACKEND ──────────────────────────────────────────────────────
function checkGitAuth(req, res, ip) {
  if (!GIT_SECRET) return "git-user";

  if (isRateLimited(ip)) {
    res.writeHead(429, { "Content-Type": "text/plain" });
    res.end("Too many failed attempts. Try again later.");
    return null;
  }

  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith("Basic ")) {
    // Credential-less probes are normal git client behavior — never count
    // them as failures (counting them caused shared-IP lockouts).
    res.writeHead(401, { "WWW-Authenticate": "Basic realm=\"git-forest\"" });
    res.end("Unauthorized");
    return null;
  }

  const base64 = auth.split(" ")[1];
  const credentials = Buffer.from(base64, "base64").toString("utf-8");
  const sep = credentials.indexOf(":");
  const user = sep === -1 ? credentials : credentials.slice(0, sep);
  const password = sep === -1 ? "" : credentials.slice(sep + 1);

  if (!password || !timingSafeEqual(password, GIT_SECRET)) {
    recordFailedAuth(ip);
    res.writeHead(403, { "Content-Type": "text/plain" });
    res.end("Forbidden");
    return null;
  }
  return user || "git-user";
}

function handleGit(req, res, ip, url) {
  const remoteUser = checkGitAuth(req, res, ip);
  if (!remoteUser) return;

  const env = {
    ...process.env,
    GIT_PROJECT_ROOT: ROOT,
    GIT_DIR: join(ROOT, ".git"),
    GIT_HTTP_EXPORT_ALL: "1",
    PATH_INFO: url.pathname.replace(/^\/git/, "") || "/",
    REQUEST_METHOD: req.method,
    CONTENT_TYPE: req.headers["content-type"] || "",
    CONTENT_LENGTH: req.headers["content-length"] || "",
    QUERY_STRING: url.search.slice(1),
    REMOTE_USER: remoteUser,
  };

  const git = spawn(GIT_HTTP_BACKEND, [], { env });
  git.on("error", (err) => {
    console.error("[git] backend spawn failed:", err.message);
    if (!res.headersSent) res.writeHead(502, { "Content-Type": "text/plain" });
    res.end("Git backend unavailable");
  });
  res.on("close", () => { try { git.kill(); } catch { } });
  if (req.method === "POST") {
    // Push packs arrive chunked (no Content-Length) — pipe until EOF.
    req.pipe(git.stdin);
    req.on("aborted", () => git.stdin.destroy());
    req.on("error", () => git.stdin.destroy());
    git.stdin.on("error", () => { });
  } else {
    git.stdin.end();
  }

  let buf = Buffer.alloc(0), parsed = false;
  git.stdout.on("data", (chunk) => {
    if (parsed) return res.write(chunk);
    buf = Buffer.concat([buf, chunk]);
    const end = buf.indexOf("\r\n\r\n");
    if (end !== -1) {
      parsed = true;
      const hdr = buf.subarray(0, end).toString();
      const status = hdr.match(/Status: (\d+)/)?.[1] || 200;
      const headers = {};
      hdr.split("\r\n").forEach(l => {
        const i = l.indexOf(":");
        if (i > 0) {
          const k = l.slice(0, i).trim();
          if (k.toLowerCase() !== "status") headers[k] = l.slice(i + 1).trim();
        }
      });
      res.writeHead(parseInt(status), headers);
      res.write(buf.subarray(end + 4));
    }
  });
  git.stderr.on("data", d => console.error(`[git stderr] ${d.toString().trim()}`));
  git.on("close", (code) => {
    if (!res.headersSent) {
      res.writeHead(code === 0 ? 200 : 502, { "Content-Type": "text/plain" });
      res.end(code === 0 ? "" : "Git backend error");
      return;
    }
    res.end();
  });
}

// ─── HTTP PROXY ────────────────────────────────────────────────────────────
// Some engines (e.g. Ant Silver) implement node:http but cannot dial unix
// sockets. Probe once at boot: if a socketPath request fails, fall back to a
// raw net-socket proxy. Capability-gated, not runtime-gated.
let RAW_PROXY = false;

async function detectProxyMode() {
  const probePath = `/tmp/forest-proxy-probe-${Date.now()}.sock`;
  const srv = net.createServer(sock => {
    sock.on("data", () => {
      sock.end("HTTP/1.1 200 OK\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
    });
  });
  await new Promise((res, rej) => { srv.once("error", rej); srv.listen(probePath, res); });
  const ok = await new Promise(resolve => {
    const r = request({ socketPath: probePath, path: "/", method: "GET", timeout: 2000 }, res => {
      res.resume();
      res.on("end", () => resolve(true));
    });
    r.on("timeout", () => { r.destroy(); resolve(false); });
    r.on("error", () => resolve(false));
    r.end();
  });
  await new Promise(res => srv.close(res));
  RAW_PROXY = !ok;
  if (RAW_PROXY) console.log("[proxy] node:http lacks unix-socket client — using raw net proxy");
}

function rawProxyToComponent(req, res, component, strippedUrl, headers) {
  const sock = net.connect({ path: component.socketPath });
  if (PROXY_TIMEOUT_MS > 0) sock.setTimeout(PROXY_TIMEOUT_MS, () => sock.destroy(new Error('component timeout')));
  res.on("close", () => { if (!res.writableFinished) sock.destroy(); });
  // Connection: close upstream — the proxy ends res when the socket closes,
  // so keep-alive would leave fetch() hanging forever.
  const fwd = Object.entries(headers).filter(([k]) => k.toLowerCase() !== 'connection');
  const head = [`${req.method} ${strippedUrl} HTTP/1.1`, `Host: forest`, ...fwd.map(([k, v]) => `${k}: ${v}`), "Connection: close", "", ""].join("\r\n");
  let buf = Buffer.alloc(0), headersSent = false;

  sock.on("connect", () => {
    sock.write(head);
    // Forward the request body without ending the socket — a FIN here can
    // race the response on minimal engines.
    req.on("data", c => sock.write(c));
  });
  sock.on("data", chunk => {
    if (headersSent) return res.write(chunk);
    buf = Buffer.concat([buf, chunk]);
    const end = buf.indexOf("\r\n\r\n");
    if (end === -1) return;
    headersSent = true;
    const lines = buf.subarray(0, end).toString().split("\r\n");
    const status = parseInt(lines[0].split(" ")[1], 10) || 502;
    const outHeaders = {};
    for (const line of lines.slice(1)) {
      const i = line.indexOf(":");
      if (i > 0) outHeaders[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
    }
    res.writeHead(status, outHeaders);
    res.write(buf.subarray(end + 4));
  });
  sock.on("error", () => {
    if (!headersSent) res.writeHead(502);
    res.end("Component unavailable");
  });
  sock.on("close", () => res.end());
}

function proxyToComponent(req, res, segment, isSubdomain = false, url = null) {
  const component = components.get(segment);
  if (!component) {
    res.writeHead(502);
    return res.end("Component unavailable");
  }

  // Forward the path we actually routed on (normalized), not the raw req.url —
  // otherwise '/./blog/x' reaches the component as a different path than routed.
  let strippedUrl;
  if (isSubdomain) {
    strippedUrl = (url ? url.pathname : req.url) + (url ? url.search : '');
  } else {
    const pathname = url ? url.pathname : req.url.split('?')[0];
    const search = url ? url.search : (req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '');
    const prefixLength = segment.length + 1;
    strippedUrl = pathname.slice(prefixLength) + search;
    if (!strippedUrl.startsWith('/')) strippedUrl = '/' + strippedUrl;
  }

  const headers = { ...req.headers };
  Object.assign(headers, identityHeaders(req));

  if (RAW_PROXY) return rawProxyToComponent(req, res, component, strippedUrl, headers);

  const proxyReq = request({
    agent: proxyAgent,
    socketPath: component.socketPath,
    path: strippedUrl,
    method: req.method,
    headers
  }, (proxyRes) => {
    const outHeaders = { ...proxyRes.headers };
    // Merge the kernel's Set-Cookie (device identity) with the component's —
    // previously the component's header clobbered the kernel's entirely.
    const mine = res.getHeader('Set-Cookie');
    res.removeHeader('Set-Cookie');
    if (mine) {
      const combined = [].concat(mine, outHeaders['set-cookie'] || []);
      outHeaders['set-cookie'] = combined;
    }
    res.writeHead(proxyRes.statusCode, outHeaders);
    proxyRes.pipe(res);
  });

  if (PROXY_TIMEOUT_MS > 0) {
    proxyReq.setTimeout(PROXY_TIMEOUT_MS, () => proxyReq.destroy(new Error('component timeout')));
  }
  res.on("close", () => { if (!res.writableFinished) proxyReq.destroy(); });
  proxyReq.on("error", () => {
    if (!res.headersSent) res.writeHead(502);
    res.end("Component unavailable");
  });
  req.pipe(proxyReq);
}

// ─── BACKGROUND BACKUP SYNC ────────────────────────────────────────────────
async function syncToBackup() {
  if (!GIT_BACKUP_URL) return;

  try {
    try {
      await exec('git', ['remote', 'get-url', 'backup'], { cwd: ROOT });
    } catch {
      await exec('git', ['remote', 'add', 'backup', GIT_BACKUP_URL], { cwd: ROOT });
    }

    let needsPush = true;
    try {
      const { stdout: count } = await exec('git', ['rev-list', '--count', 'backup/main..main'], { cwd: ROOT });
      if (parseInt(count.trim(), 10) === 0) {
        needsPush = false;
      }
    } catch {
      needsPush = true;
    }

    if (!needsPush) return;

    console.log(`[backup] 🔄 New commits detected. Pushing to backup...`);
    await exec('git', ['push', '--set-upstream', 'backup', 'main'], { cwd: ROOT });
    console.log('[backup] ✅ Synced to backup');
  } catch (err) {
    console.error('[backup] ⚠️ Sync failed:', err.stderr || err.message);
  }
}

// ─── HTTP SERVER ────────────────────────────────────────────────────────────
const server = createServer(async (req, res) => {
  try {
    addSecurityHeaders(res);

    const url = new URL(req.url, "http://localhost");
    const path = url.pathname;
    let ip;
    const clientIp = () => (ip ??= getClientIp(req));

    const internalToken = req.headers['x-forest-token'];
    const isInternalCall = isValidInternalToken(internalToken);

    // Throttle invalid token guesses on every path, not just /git — the
    // reload/status endpoints are a guessing oracle.
    if (internalToken && !isInternalCall) {
      if (isRateLimited(clientIp())) {
        res.writeHead(429, { "Content-Type": "text/plain" });
        return res.end("Too many failed attempts. Try again later.");
      }
      recordFailedAuth(clientIp());
    }

    if (!isInternalCall) {
      delete req.headers['x-forest-device-id'];
      delete req.headers['x-forest-token'];
      delete req.headers['x-forest-user-id'];
    }

    // Identity is only consumed by the component proxy — static files, /git
    // and /_forest/* never pay for HMAC verification or cookie issuance.
    let identityDone = false;
    const ensureIdentity = () => {
      if (identityDone) return;
      identityDone = true;
      if (!isInternalCall) {
        processIdentity(req, res);
        if (req.forestDeviceId) req.headers['x-forest-device-id'] = req.forestDeviceId;
      } else if (req.headers['x-forest-device-id']) {
        req.forestDeviceId = req.headers['x-forest-device-id'];
      }
    };

    const host = (req.headers.host || '').split(':')[0];
    const parts = host.split('.');
    const subdomain = parts[0];

    if (host !== 'localhost' && host !== '127.0.0.1' && parts.length > 1 && components.has(subdomain)) {
      ensureIdentity();
      return proxyToComponent(req, res, subdomain, true, url);
    }

    if (path === "/_forest/health" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "text/plain" });
      return res.end("OK");
    }

    if (path === "/_forest/reload" && req.method === "POST") {
      if (!isInternalCall) {
        res.writeHead(403, { "Content-Type": "text/plain" });
        return res.end("Forbidden: Invalid reload token");
      }

      const changedDirsHeader = req.headers['x-forest-changed-dirs'];
      let targetComponents = null;

      if (changedDirsHeader) {
        targetComponents = changedDirsHeader.split(',').map(d => d.trim()).filter(d => d.length > 0);
      }

      performReload(targetComponents).catch(err => console.error("[sync] Async reload failed:", err));

      res.writeHead(200, { "Content-Type": "text/plain" });
      return res.end("Reload triggered");
    }

    if (path === "/_forest/status" && req.method === "GET") {
      if (!isInternalCall) {
        res.writeHead(403, { "Content-Type": "text/plain" });
        return res.end("Forbidden: Invalid status token");
      }

      const uptime = Date.now() - startTime;
      const componentInfo = {};
      for (const [name, component] of components) {
        const componentUptime = component.startTime ? Date.now() - component.startTime : 0;
        componentInfo[name] = {
          socketPath: component.socketPath,
          pid: component.proc.pid,
          uptime_ms: componentUptime,
          uptime_human: `${Math.floor(componentUptime / 60000)}m ${Math.floor((componentUptime % 60000) / 1000)}s`
        };
      }

      const status = {
        status: "healthy",
        uptime: uptime,
        uptime_human: `${Math.floor(uptime / 60000)}m ${Math.floor((uptime % 60000) / 1000)}s`,
        port: PORT,
        components: componentInfo,
        component_count: components.size,
        git_auth_enabled: !!GIT_SECRET,
        proxy_trust_enabled: TRUST_PROXY,
        git_http_backend: GIT_HTTP_BACKEND,
        is_reloading: isReloading,
        breath_state: sleepState,
        breath_count: breathCount,
        commit_count: commitCount,
        device_user_mappings: deviceUserMap.size
      };

      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify(status, null, 2));
    }

    // Exact prefix match — '/github.png' or '/git-notes/...' must not be
    // swallowed by the git backend.
    if (path === "/git" || path.startsWith("/git/")) {
      if (!GIT_SECRET) {
        res.writeHead(404, { "Content-Type": "text/plain" });
        return res.end("Not Found");
      }
      return handleGit(req, res, clientIp(), url);
    }

    const segment = path.split("/")[1];
    if (segment && components.has(segment)) {
      if (path === `/${segment}`) {
        res.writeHead(301, { "Location": `/${segment}/${url.search}` });
        return res.end();
      }
      ensureIdentity();
      return proxyToComponent(req, res, segment, false, url);
    }

    await serveStatic(req, res, url);
  } catch (err) {
    console.error("[core] Unhandled error:", err);
    if (!res.headersSent) res.writeHead(500, { "Content-Type": "text/plain" });
    res.end("Internal Server Error");
  }
});

// ─── RELOAD MANAGER ────────────────────────────────────────────────────────
// A reload that arrives while one is in flight is merged into a pending
// request ('all' = full scan, Set = targeted dirs) and drained when the
// current reload finishes — concurrent reloads are never silently dropped.
let queuedReload;

async function performReload(targetComponents = null) {
  if (isReloading) {
    if (!targetComponents || targetComponents.length === 0 || queuedReload === 'all') {
      queuedReload = 'all';
    } else {
      queuedReload = queuedReload instanceof Set ? queuedReload : new Set();
      for (const t of targetComponents) queuedReload.add(t);
    }
    return;
  }
  isReloading = true;

  const targetMsg = targetComponents ? ` (Targeted: ${targetComponents.join(', ')})` : " (Full scan)";
  console.log(`[sync] 🔄 Performing reload${targetMsg}...`);

  try {
    const entries = await readdir(ROOT, { withFileTypes: true });
    const newFolders = new Set();

    for (const entry of entries) {
      if (entry.isDirectory() && !entry.name.startsWith(".") && entry.name !== "node_modules" && entry.name !== "public") {
        if (existsSync(join(ROOT, entry.name, "index.js"))) {
          newFolders.add(entry.name);

          if (!targetComponents || targetComponents.includes(entry.name)) {
            await swapComponent(entry.name);
          }
        }
      }
    }

    for (const name of components.keys()) {
      if (!newFolders.has(name)) {
        console.log(`[sync] 🗑️ Removing deleted /${name}`);
        killComponent(name);
        components.delete(name);
      }
    }

    console.log(`[sync] ✅ Reload complete. Active: ${[...components.keys()].join(", ") || "none"}`);
  } catch (err) {
    console.error("[sync] Reload failed:", err);
  } finally {
    isReloading = false;
    if (queuedReload !== undefined) {
      const q = queuedReload;
      queuedReload = undefined;
      performReload(q === 'all' ? null : [...q]).catch(err => console.error("[sync] Queued reload failed:", err));
    }
  }
}

// ─── GRACEFUL SHUTDOWN ──────────────────────────────────────────────────────
function gracefulShutdown(signal) {
  console.log(`[core] ⏹️ Received ${signal}. Closing HTTP server gracefully...`);

  for (const [name, component] of components) {
    component.proc.kill("SIGTERM");
    unlink(component.socketPath).catch(() => { });
  }

  server.close(() => {
    console.log('[core] ✅ Active connections finished. Exiting.');
    process.exit(0);
  });
  setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
}

process.on("SIGHUP", () => performReload());
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// ─── GIT HOOK MANAGEMENT ───────────────────────────────────────────────────
async function ensureGitHook() {
  const hooksDir = join(ROOT, '.git', 'hooks');
  if (!existsSync(hooksDir)) await mkdir(hooksDir, { recursive: true });

  const coreURL = `http://localhost:${PORT}`;

  const postReceive = `#!/bin/sh
# Forest Git Hook - Dynamically generated by index.js
while read oldrev newrev refname; do
    if [ "$newrev" = "0000000000000000000000000000000000000000" ]; then continue; fi
    if [ "$refname" != "refs/heads/main" ] && [ "$refname" != "refs/heads/master" ]; then continue; fi
    if [ "$oldrev" = "0000000000000000000000000000000000000000" ]; then
        curl -s -X POST -H "x-forest-token: ${RELOAD_TOKEN}" ${coreURL}/_forest/reload > /dev/null 2>&1 || true
        continue
    fi
    if git diff --name-only $oldrev $newrev | grep -q "^index.js$"; then
        # Never restart PID 1 for a broken core — the git endpoint lives in the
        # same process, so a syntax error would brick the deploy channel.
        # .mjs extension forces the ESM parse goal; plain 'node --check' on a
        # .js file can false-pass.
        CHK=$(mktemp /tmp/gf-core-check-XXXXXX.mjs)
        if git show $newrev:index.js > "$CHK" 2>/dev/null && node --check "$CHK" >/dev/null 2>&1; then
            echo "[git-forest] Core updated. Triggering full container restart."
            kill -TERM 1
        else
            echo "[git-forest] Core index.js failed syntax check - NOT restarting. Fix and push again."
        fi
        rm -f "$CHK"
        exit 0
    fi
    # Only directories that actually contain index.js are components — root
    # files (README.md, users.json, ...) must not be treated as component names.
    CHANGED_DIRS=$(git diff --name-only $oldrev $newrev | grep -v "^index.js$" | grep -v "^public/" | grep -v "^\\.env" | sed 's|/.*||' | sort -u | while read d; do git cat-file -e "$newrev:$d/index.js" 2>/dev/null && echo "$d"; done | tr '\\n' ',' | sed 's/,$//')
    if [ -n "$CHANGED_DIRS" ]; then
        echo "[git-forest] Targeted reload for: $CHANGED_DIRS"
        curl -s -X POST -H "x-forest-token: ${RELOAD_TOKEN}" -H "x-forest-changed-dirs: $CHANGED_DIRS" ${coreURL}/_forest/reload > /dev/null 2>&1 || true
    else
        echo "[git-forest] No specific component changes detected. Triggering full reload."
        curl -s -X POST -H "x-forest-token: ${RELOAD_TOKEN}" ${coreURL}/_forest/reload > /dev/null 2>&1 || true
    fi
done
`;

  // Local commits act as local deploys: diff HEAD@{1}..HEAD, map touched
  // paths to top-level component dirs, and ping a targeted reload.
  // Autonomic commits (breathing/sleep/heal/seed) carry GIT_FOREST_AUTONOMIC=1
  // and exit immediately — memory must never trigger deploys.
  const postCommit = `#!/bin/sh
# Forest Git Hook - post-commit: commits are local deploys.
[ "$GIT_FOREST_AUTONOMIC" = "1" ] && exit 0

CHANGED_DIRS=$(git diff --name-only 'HEAD@{1}' HEAD 2>/dev/null | grep "/" | sed 's|/.*||' | sort -u | while read d; do git cat-file -e "HEAD:$d/index.js" 2>/dev/null && echo "$d"; done | tr '\\n' ',' | sed 's/,$//')
if [ -n "$CHANGED_DIRS" ]; then
    echo "[git-forest] Commit deploy: $CHANGED_DIRS"
    curl -s -X POST -H "x-forest-token: ${RELOAD_TOKEN}" -H "x-forest-changed-dirs: $CHANGED_DIRS" ${coreURL}/_forest/reload > /dev/null 2>&1 || true
elif git diff --name-only 'HEAD@{1}' HEAD 2>/dev/null | grep -q "^index.js$"; then
    echo "[git-forest] Core index.js changed - restart the forest to pick it up."
fi
`;

  try {
    await writeFile(join(hooksDir, 'post-receive'), postReceive, { mode: 0o755 });
    await writeFile(join(hooksDir, 'post-commit'), postCommit, { mode: 0o755 });
  } catch (err) {
    console.error('[boot] ❌ Failed to write git hooks:', err.message);
    throw err;
  }

  // Append-only history on the /git origin — blocks force-push and branch
  // deletion.
  await exec('git', ['config', 'receive.denyNonFastForwards', 'true'], { cwd: ROOT }).catch(() => { });
  await exec('git', ['config', 'receive.denyDeletes', 'true'], { cwd: ROOT }).catch(() => { });
  console.log('[boot] 🛡️  Git receive: non-fast-forward and delete denied');
}

// ─── GIT INITIALIZATION ────────────────────────────────────────────────────
async function freshInit() {
  console.log('[boot] 🌱 Initializing fresh Git repository...');
  try {
    await exec('git', ['init', '-b', 'main'], { cwd: ROOT });
    await exec('git', ['config', 'user.email', 'forest@local'], { cwd: ROOT });
    await exec('git', ['config', 'user.name', 'Forest Server'], { cwd: ROOT });
    await exec('git', ['config', 'receive.denyCurrentBranch', 'updateInstead'], { cwd: ROOT });
    if (!existsSync(join(ROOT, '.gitignore'))) {
      await writeFile(join(ROOT, '.gitignore'),
        '# git-forest soil — never commit secrets or runtime state\n' +
        '.env\n.env.local\n.env.production\n.env.*.local\nusers.json\n*.sock\n',
        { mode: 0o644 });
      console.log('[boot] 📄 Wrote default .gitignore');
    }
    await exec('git', ['add', '.'], { cwd: ROOT });

    const { stdout: staged } = await exec('git', ['diff', '--staged', '--name-only'], { cwd: ROOT });
    if (staged.trim()) {
      await exec('git', ['commit', '-m', 'chore: initial forest seed'], { cwd: ROOT, env: AUTONOMIC_GIT_ENV });
      console.log('[boot] ✅ Initial files committed to Git.');
    }
    console.log('[boot] ✅ Git repository initialized and configured.');
  } catch (err) {
    console.error('[boot] ⚠️ Failed to initialize Git:', err.message);
  }
}

// ─── SELF-HEALING ───────────────────────────────────────────────────────────
async function healGitState() {
  try {
    const { stdout: status } = await exec('git', ['status', '--porcelain'], { cwd: ROOT });

    if (status.trim()) {
      console.log('[boot] 🩹 Dirty Git state detected. Healing...');
      await exec('git', ['add', '-u'], { cwd: ROOT });

      const { stdout: staged } = await exec('git', ['diff', '--staged', '--name-only'], { cwd: ROOT });
      if (staged.trim()) {
        await exec('git', ['commit', '-m', 'chore: auto-heal tracked files after boot'], { cwd: ROOT, env: AUTONOMIC_GIT_ENV });
        console.log('[boot] ✅ Tracked files healed and committed.');
      } else {
        console.log('[boot] ℹ️ Dirty state consists only of untracked files (likely component data). Left uncommitted to protect Git history.');
      }
    }
  } catch (err) {
    console.error('[boot] ⚠️ Git heal failed:', err.message);
  }
}

// ─── WEBSOCKET UPGRADE HANDLER ──────────────────────────────────────────────
function setupWebSocketUpgrade() {
  server.on('upgrade', (req, socket, head) => {
    try {
      const internalToken = req.headers['x-forest-token'];
      const isInternalCall = isValidInternalToken(internalToken);

      const url = new URL(req.url, "http://localhost");
      const path = url.pathname;
      const segment = path.split("/")[1];

      if (!segment || !components.has(segment)) {
        socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
        socket.destroy();
        return;
      }

      // Identity only matters once we know a component will receive the upgrade.
      if (!isInternalCall) {
        delete req.headers['x-forest-device-id'];
        delete req.headers['x-forest-token'];
        delete req.headers['x-forest-user-id'];
        processIdentity(req, null);
        if (req.forestDeviceId) req.headers['x-forest-device-id'] = req.forestDeviceId;
      } else if (req.headers['x-forest-device-id']) {
        req.forestDeviceId = req.headers['x-forest-device-id'];
      }

      const component = components.get(segment);
      const componentSocket = net.connect(component.socketPath);

      componentSocket.on('connect', () => {
        const strippedPath = path.slice(segment.length + 1) || '/';
        const fullPath = strippedPath + url.search;

        let httpRequest = `${req.method} ${fullPath} HTTP/1.1\r\n`;
        const idHeaders = identityHeaders(req);
        for (const [key, value] of Object.entries(req.headers)) {
          const lower = key.toLowerCase();
          // Identity headers are re-emitted once below — skip to avoid the
          // duplicated 'x-forest-device-id' (and never forward user-id twice).
          if (lower === 'x-forest-device-id' || lower === 'x-forest-user-id') continue;
          if (Array.isArray(value)) {
            for (const v of value) httpRequest += `${key}: ${v}\r\n`;
          } else {
            httpRequest += `${key}: ${value}\r\n`;
          }
        }
        for (const [key, value] of Object.entries(idHeaders)) {
          httpRequest += `${key}: ${value}\r\n`;
        }
        httpRequest += '\r\n';

        componentSocket.write(httpRequest);
        if (head && head.length > 0) componentSocket.write(head);

        socket.pipe(componentSocket);
        componentSocket.pipe(socket);
      });

      componentSocket.on('error', (err) => {
        console.error(`[ws] Component socket error:`, err.code, err.message);
        if (!socket.destroyed) {
          socket.write('HTTP/1.1 502 Bad Gateway\r\n\r\n');
          socket.destroy();
        }
      });

      socket.on('error', (err) => {
        console.error(`[ws] Client socket error:`, err.code, err.message);
        componentSocket.destroy();
      });

      componentSocket.on('close', () => {
        if (!socket.destroyed) socket.destroy();
      });

      socket.on('close', () => {
        if (!componentSocket.destroyed) componentSocket.destroy();
      });
    } catch (err) {
      console.error('[ws] Upgrade handler exception:', err);
      if (!socket.destroyed) {
        socket.write('HTTP/1.1 500 Internal Server Error\r\n\r\n');
        socket.destroy();
      }
    }
  });
}

// ─── BOOT SEQUENCE ──────────────────────────────────────────────────────────
async function boot() {
  if (AUTONOMOUS_GIT) await healGitState();

  const lockFiles = ['.git/index.lock', '.git/config.lock', '.git/HEAD.lock'];
  for (const lock of lockFiles) {
    await unlink(join(ROOT, lock)).catch(() => { });
  }

  if (!existsSync(join(ROOT, '.git'))) {
    console.log('[boot] 🌱 No Git repository found.');
    if (GIT_BACKUP_URL) {
      console.log('[boot] 🔄 Attempting to restore from git backup...');
      try {
        // 'git clone <url> .' fails into a non-empty ROOT (index.js already
        // exists) — init + fetch + checkout works in the Docker layout too.
        await exec('git', ['init', '-b', 'main'], { cwd: ROOT });
        await exec('git', ['remote', 'add', 'backup', GIT_BACKUP_URL], { cwd: ROOT });
        await exec('git', ['fetch', 'backup'], { cwd: ROOT });
        await exec('git', ['checkout', '-f', '-B', 'main', 'backup/main'], { cwd: ROOT });
        console.log('[boot] ✅ Successfully restored from backup.');
      } catch (err) {
        console.error('[boot] ⚠️ Clone failed. Falling back to fresh init.', err.message);
        await freshInit();
      }
    } else {
      await freshInit();
    }
  }

  await ensureGitHook();
  console.log('[boot] 🪝 Git post-receive hook synced with current reload token.');

  watchDeviceMap();

  const entries = await readdir(ROOT, { withFileTypes: true });
  const componentDirs = [];
  for (const entry of entries) {
    if (entry.isDirectory() && !entry.name.startsWith(".") && entry.name !== "node_modules" && entry.name !== "public") {
      if (existsSync(join(ROOT, entry.name, "index.js"))) componentDirs.push(entry.name);
    }
  }
  // Components spawn concurrently — serial boot paid up to
  // COMPONENT_BOOT_TIMEOUT_MS per component before listen.
  await Promise.all(componentDirs.map(name => swapComponent(name)));

  if (GIT_BACKUP_URL) {
    console.log(`[backup] 🔄 Git backup enabled. Syncing every ${BACKUP_INTERVAL_MS / 60000} minutes.`);
    setTimeout(syncToBackup, BACKUP_INITIAL_DELAY_MS);
    setInterval(syncToBackup, BACKUP_INTERVAL_MS);
  }

  await detectProxyMode();

  server.listen(PORT, () => {
    console.log(`[ready] http://localhost:${PORT} | components: ${[...components.keys()].join(", ") || "none"}`);
    console.log(`[security] Git Auth: ${GIT_SECRET ? 'ENABLED (Timing-Safe)' : 'DISABLED'} | Proxy Trust: ${TRUST_PROXY ? 'ON' : 'OFF'}`);
    console.log(`[git] HTTP Backend: ${GIT_HTTP_BACKEND}`);
    if (AUTONOMOUS_GIT) {
      console.log(`[breath] 🌬️ Autonomic Git management started (${BREATH_MS}ms breath, ${SLEEP_AFTER_MS}ms sleep)`);
    } else {
      console.log('[boot] 🌱 Dormant — no GIT_SECRET, Git is manual');
    }
    console.log(`[boot] ⏱️  Component boot timeout: ${COMPONENT_BOOT_TIMEOUT_MS / 1000}s (exponential backoff)`);
  });

  setupWebSocketUpgrade();
  if (AUTONOMOUS_GIT) startBreathing();
}

boot();