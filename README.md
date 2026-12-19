# 🌲 git-forest

> A sovereign runtime where the filesystem is the database, directories are autonomous agents, and Git is the arrow of time.

```
┌─────────────────────────────────────────────────────────────┐
│  Layer 8: Identification (userId ↔ deviceId mapping)        │
├─────────────────────────────────────────────────────────────┤
│  Layer 7: Authentication (deviceID as httpOnly cookie)      │
├─────────────────────────────────────────────────────────────┤
│  Layer 6: Seeds (MD-LD portable specifications)             │
├─────────────────────────────────────────────────────────────┤
│  Layer 5: Memory (Git — autonomic, append-only history)     │
├─────────────────────────────────────────────────────────────┤
│  Layer 4: Truth (Filesystem — shared, plain text reality)   │
├─────────────────────────────────────────────────────────────┤
│  Layer 3: Membrane (Unix Domain Sockets — isolation)        │
├─────────────────────────────────────────────────────────────┤
│  Layer 2: Projection (HTML/CSS — ephemeral UI)              │
├─────────────────────────────────────────────────────────────┤
│  Layer 1: Will (JavaScript — persistent logic & state)      │
└─────────────────────────────────────────────────────────────┘
```

This is not a framework. It is a realignment of computational ontology — a declaration that software can be **owned, understood, and evolved** by a single person with a text editor.

---

## I. The Eight Layers of Sovereignty

Modern software engineering suffers from the **Database Illusion** and **Platform Dependency**. We rent infrastructure, configure abstractions we do not control, and deploy through pipelines owned by corporations whose interests diverge from our own.

`git-forest` returns to first principles. Every byte of the system can be understood through eight layers:

| Layer | Metaphor | Abstraction | Technology |
|-------|----------|-------------|------------|
| **1. The Will** | The living process | Business logic, state transitions | Node.js (zero dependencies) |
| **2. The Projection** | The visible form | HTTP responses, user interfaces | HTML + CSS + vanilla JS |
| **3. The Membrane** | The sovereign boundary | Request routing, isolation | Unix Domain Sockets |
| **4. The Truth** | The shared reality | Code + Knowledge + Soil | Filesystem (plain text) |
| **5. The Memory** | The arrow of time | Append-only history, consensus | Git (autonomic commits) |
| **6. The Seeds** | The reproductive unit | Portable specifications | MD-LD (Markdown-Linked Data) |
| **7. Authentication** | The device's claim | "I am this browser" | HMAC-signed httpOnly cookie |
| **8. Identification** | The person's link | "This device belongs to Alice" | Device-to-user mapping |

When you synthesize these primitives, you bypass the industrial complex of software development. You need no permission. You open a text editor, write 300 lines of JavaScript, and author an autonomous agent that lives, breathes, and remembers.

---

## II. The Forest Ontology: Code, Knowledge, and Soil

Every byte in a git-forest belongs to one of three substances. The `.gitignore` file is not a cleanup list — it is a **declarative policy schema** that defines the boundary between them.

### The Three Substances

| Substance | Metaphor | Persistence | Examples |
|-----------|----------|-------------|----------|
| **Code** | The tree's DNA | Versioned in Git | `index.js`, `public/forest-styles.css` |
| **Knowledge** | The tree's rings | Versioned in Git | `catalog/offers.md`, `content/**/*.md` |
| **Soil** | The nutrients | Ephemeral, ignored | `users.json`, `sessions/`, `votes.jsonl` |

**The Rule:** Anything not in `.gitignore` is committed to Git. Anything in `.gitignore` is sovereign to the local container. The core flow is *photosynthesis*: components absorb raw data (Soil), apply logic (Code), and elevate it into auditable history (Knowledge).

### The Exemplar: `users.json`

The `users.json` file at the forest root is the primary example of Soil. It is a volatile cache — a temporary shared state file that enables efficient coordination between the kernel and user-managing components.

**Why it exists:** The kernel needs to know which device belongs to which user in order to inject `x-forest-user-id` headers. Scanning MD-LD profile files on every request would be wasteful. A flat JSON file, watched by the kernel via `fs.watch`, provides O(1) lookups with zero parsing overhead.

**Why it is ignored:** `users.json` is derivable. On boot, any user-managing component can scan its semantic profile files and reconstruct the mapping. If the file is lost, it is rebuilt. If it is edited manually, it is respected. It is soil — the fertile medium in which identity coordination happens, not the knowledge itself.

**The write contract:** every writer must write atomically — `writeFile` to a temp path, then `rename` over `users.json` (see `syncStateFile` in the user component below). The kernel tolerates torn reads (a parse error keeps the last good map), but atomic writes are what make concurrent components safe.

This is why most forest `.gitignore` files include a broad `*.json` pattern. JSON happens to be the most efficient format for temporary shared state — not because we encourage it, but because we acknowledge its inevitable presence as part of a living ecosystem. When components need to coordinate quickly, they reach for the soil. When they need to remember, they reach for MD-LD.

### The Ground Cover: `public/`

The `public/` directory is the **grass cover** — the first safe boundary between the forest and the external world.

1. **Safe for Crawlers**: Bots and search engines can safely crawl `public/` without triggering component logic.
2. **Static Sovereignty**: HTML, CSS, and client-side JavaScript live here, served directly by the kernel with zero component overhead.
3. **The Emergence Point**: Components grow *through* this layer. When a request arrives for `/user/profile`, the kernel checks if `user/` exists as a component. If yes, it proxies the request. If no, it serves `public/user/profile.html` (if it exists).
4. **The Seed Bank**: MD-LD documents in `public/` (like `public/ontology.md`) serve as seeds — portable specifications that can reproduce entire components in any environment.

---

## III. The Identity Protocol (Layers 7 & 8)

Identity in git-forest is split into two distinct but related concerns: **Authentication** (proving the device is itself) and **Identification** (linking the device to a person).

### Layer 7: Authentication

Every request that reaches a component arrives with a signed cookie containing a `deviceId` (static files, `/git`, and `/_forest/*` never issue cookies):

```
forest_session = {deviceId}.{issuedAt}.{signature}
```

The signature is HMAC-SHA256 over `{deviceId}.{issuedAt}` using a secret known only to the kernel. The cookie is `HttpOnly`, `SameSite=Lax`, and conditionally `Secure`. It lives for 90 days and is automatically renewed 30 days before expiry.

When the browser returns, the kernel verifies the signature with `crypto.timingSafeEqual` and extracts the `deviceId`. If verification fails, a new device is issued. This proves the device is itself — but says nothing about who owns it.

### Layer 8: Identification

Identification is the moment a device is linked to a person. A user arrives, types a nickname, and the user component writes:

```json
// /users.json
{
  "8ec1fe132416fbb2": "alice"
}
```

Now the kernel knows: when device `8ec1fe...` makes a request, inject `x-forest-user-id: alice`.

**The user's responsibility space:**
- Setting a nickname (the minimum identification)
- Issuing time-limited recovery links to claim additional devices
- Optionally adding TOTP, passkeys, or other factors
- Unlinking devices when they are lost or compromised

The kernel doesn't care how identification happens. It only reads `users.json` and trusts the mapping. This is sovereignty in action — the identity protocol is owned by the forest operator, not the platform.

---

## IV. The Breathing Kernel

The kernel of git-forest is not a request handler. It is an **autonomic nervous system**.

### How Breathing Works

Components write files. They don't know Git exists. They don't know commits exist. They write to the soil, and the forest breathes on its own schedule:

```
🌬️ [breath] user alice payments · 3 users forum
😴 [introspect] Sleep | Uptime: 42m | Breaths: 156 | Commits: 89
🧹 [introspect] Consolidated orphaned changes
🌑 [introspect] Deep sleep | Pruning reflog, repacking objects...
```

**The breath cycle:**
- Every **20 seconds** during activity: check for changes, stage them, commit with a semantic message
- After **2 minutes** of quiet: enter sleep mode, consolidate orphaned changes
- After **10 minutes** of deep quiet: enter deep sleep, prune reflog, repack Git objects

This is not a metaphor. It is literal. The kernel reads file paths and *understands* what happened:
- `users/alice/payments.md` → `user alice payments`
- `catalog/items.md` → `catalog knowledge`
- `users/index.js` → `deploy users`

The forest breathes without being asked. It consolidates during sleep. It derives meaning from the filesystem without being told what happened. It maintains Git history the way your heart maintains blood flow — continuously, rhythmically, without conscious effort.

### The Mycelium Network

The kernel watches `/users.json` at the forest root. When the file changes, it reloads the device-to-user mapping into memory. Every request is then enriched with:

- `x-forest-device-id`: the authenticated device (always present)
- `x-forest-user-id`: the identified user (if the device is linked)

Components read these headers directly. No HTTP calls. No JSON parsing. No latency. This is the mycelium — the fungal web connecting all trees through the shared soil.

---

## V. Component Architecture

A component is any root-level directory containing an `index.js`. It is an autonomous agent — a tree in the forest, connected to other trees by the mycelium of shared files.

### The Agentic Contract

Every component must fulfill three obligations:

#### 1. The Membrane (Routing & Context)

The kernel strips the component prefix from the URL. `/catalog/checkout` arrives at the `catalog` worker as `/checkout`. Components are entirely path-agnostic.

**Crucial:** Always use relative paths in your HTML (`<form action="./checkout">`). This ensures the component remains context-aware and portable across local, subdomain, and tunneled environments.

#### 2. The Lifecycle (Zero-Downtime)

Workers listen on `process.env.SOCKET_PATH`. Readiness is signaled by the socket file existing and accepting connections. The kernel polls with exponential backoff (up to 15 seconds). No IPC is required.

```javascript
import { createServer } from 'node:http';

const server = createServer((req, res) => { /* ... */ });

server.listen(process.env.SOCKET_PATH, () => {
  console.log('Component ready');
});

process.on('SIGTERM', () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 3000).unref();
});
```

#### 3. The Teleology (Just Write Files)

Components **never** run `git` commands. They **never** send commit requests. They just write to the filesystem. The forest breathes on its own schedule.

```javascript
import { appendFile } from 'node:fs/promises';

await appendFile('users/alice/payments.md', '\n## Payment ...\n');
// That's it. No commit call. No IPC. The kernel handles the rest.
```

### A Runnable User Component

The following is a complete, self-contained user component that demonstrates the full lifecycle: scanning MD-LD profiles, parsing them, building device-to-user mappings, and writing the shared state file.

```javascript
// user/index.js — Minimal sovereign user management
import { createServer } from 'node:http';
import { readFile, writeFile, appendFile, rename, readdir, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import crypto from 'node:crypto';
import { parse } from '../public/mdld-parse.js';

const COMPONENT_DIR = process.env.COMPONENT_DIR;
const ROOT = join(COMPONENT_DIR, '..');
const PROFILES_DIR = join(COMPONENT_DIR, 'profiles');
const STATE_FILE = join(ROOT, 'users.json');
const PREFIX = 'https://example.com/user/';

const deviceMap = new Map();

// Rebuild the device map from semantic profile files
async function rebuildDeviceMap() {
  deviceMap.clear();
  if (!existsSync(PROFILES_DIR)) return;

  for (const entry of await readdir(PROFILES_DIR, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const userId = entry.name.replace('.md', '');
    try {
      const { quads } = parse({ text: await readFile(join(PROFILES_DIR, entry.name), 'utf8') });
      for (const q of quads) {
        if (q.predicate.value.endsWith('hasDevice')) {
          const deviceId = q.object.value.split('/').pop();
          deviceMap.set(deviceId, userId);
        }
      }
    } catch (err) {
      console.error(`[user] Failed to parse ${entry.name}:`, err.message);
    }
  }
  console.log(`[user] 🗺️ Rebuilt device map: ${deviceMap.size} devices`);
}

// Atomically write the shared state file
async function syncStateFile() {
  const content = JSON.stringify(Object.fromEntries(deviceMap), null, 2);
  const tmpPath = STATE_FILE + '.tmp';
  await writeFile(tmpPath, content, 'utf8');
  await rename(tmpPath, STATE_FILE);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const path = url.pathname;
  const deviceId = req.headers['x-forest-device-id'];

  if (!deviceId) {
    res.writeHead(403);
    return res.end('No device identity');
  }

  // Claim a new user account for this device
  if (path === '/claim' && req.method === 'POST') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', async () => {
      const label = new URLSearchParams(body).get('label')?.trim() || 'Anonymous';
      const userId = crypto.randomBytes(4).toString('hex');

      const profile = `[user] <${PREFIX}>

# ${label} {=user:account/${userId} .user:User label}
[Device ${deviceId.slice(0, 8)}] {=user:device/${deviceId} ?user:hasDevice}
`;
      await mkdir(PROFILES_DIR, { recursive: true });
      await writeFile(join(PROFILES_DIR, `${userId}.md`), profile);
      deviceMap.set(deviceId, userId);
      await syncStateFile();

      res.writeHead(303, { 'Location': './' });
      res.end();
    });
    return;
  }

  // Dashboard
  const userId = deviceMap.get(deviceId);
  res.writeHead(200, { 'Content-Type': 'text/html' });
  res.end(userId
    ? `<h1>Welcome</h1><p>User: ${userId}</p><p>Device: ${deviceId.slice(0, 8)}...</p>`
    : `<h1>Claim Account</h1>
       <form method="POST" action="./claim">
         <input name="label" placeholder="Your name" required>
         <button>Claim</button>
       </form>`
  );
});

async function boot() {
  await rebuildDeviceMap();
  await syncStateFile();
  server.listen(process.env.SOCKET_PATH, () => {
    console.log(`[user] 🌲 Ready (${deviceMap.size} devices mapped)`);
  });
}

boot();
```

This is the entire user component — under 100 lines of logic. It scans MD-LD profile files on boot, rebuilds the device map, writes the shared state file, and serves a minimal dashboard. The kernel watches the state file and enriches every request across the forest.

### The Two Patterns

**Consumer Pattern (most components):** Just read `x-forest-user-id` from the headers. No HTTP calls, no JSON parsing, no overhead.

```javascript
const userId = req.headers['x-forest-user-id'];
if (!userId) return res.writeHead(401).end('Please log in');
const ledger = await readFile(`users/${userId}/payments.md`, 'utf8');
```

**Producer Pattern (user-managing components):** Rebuild from semantic files on boot, sync the state file on every mutation. The component owns the knowledge; `users.json` is the volatile cache.

### Starter Templates

The repo ships a `templates/` directory of ready-to-plant components — `blog`, `chat`, `eval`, `notes`, `video`, `tunnel`, `user`, `notify`, `test`, `test-identity`. Each is a complete working agent with its own README, seed files, and `.gitignore` marking its Soil. Copy one to the forest root, commit (or reload), and it mounts — every template's only external dependency is `public/mdld-parse.js`, the single-file MD-LD engine in the ground cover.

---

## VI. The DNA Double Helix: JS + MD-LD

A forest component has two strands, expressed in two distinct but coupled domains:

- **JavaScript** is the **behavioral strand** — what happens when requests arrive, how state transitions, where logic branches.
- **MD-LD** is the **declarative strand** — what entities exist, what relationships hold, what the domain means.

Each strand is derivable from the other. Given a complete MD-LD ontology, a capable agent can generate conforming JavaScript. Given a complete JavaScript implementation, a capable agent can extract the MD-LD ontology it implicitly enforces. Together, they form a **self-correcting interactive knowledge substrate** — when one strand drifts, the other reveals the divergence.

### Choosing Between the Strands

If you had to choose one without access to a trusted LLM and the capacity to test the resulting output properly, **choose JavaScript**. Code is the behavioral truth. It runs. It fails. It reveals its errors. MD-LD without verification is aspirational; JavaScript without documentation is still functional.

But when you have an LLM available, MD-LD becomes a 10x accelerator. You write the ontology once — the entities, the activities, the relationships — and the agent generates conforming code in seconds. The ontology becomes the specification, the test suite, and the documentation, all in one file.

The two strands are not in competition. They are **complementary expressions of the same truth**. The code enacts the ontology. The ontology describes the code. Either can be regenerated from the other. This is the DNA of a forest component — the double helix that makes it alive, self-correcting, and reproducible.

```
         ┌──────────────────┐
         │  Component DNA   │
         ├──────────────────┤
   ┌─────┤ index.js (Will)  │◄──── behavioral strand
   │     ├──────────────────┤
   │     │ index.md (Seed)  │◄──── declarative strand
   │     └──────────────────┘
   │              ▲
   │              │ derivable from each other
   │              ▼
   │     ┌──────────────────┐
   └────►│ instances/*.md   │◄──── Knowledge (versioned)
         ├──────────────────┤
         │ state/*.json     │◄──── Soil (ephemeral)
         └──────────────────┘
```

---

## VII. The Seed Protocol: MD-LD as Reproductive Unit

**MD-LD (Markdown-Linked Data)** is the seed — a portable specification that can reproduce entire components in any environment.

### How Seeds Work

An `index.md` MD-LD document in `<component>/` directory (like `poll/index.md`) contains:
- **Entity definitions**: What exists (classes, properties, relationships)
- **Activity definitions**: What happens (processes, inputs, outputs)
- **Semantic examples**: Real instances that validate the schema

When an LLM agent reads this seed, it can:
1. Generate the component's `index.js` (the behavioral strand)
2. Create the filesystem structure (the root system)
3. Populate initial state (the first leaves)
4. Deploy and run (the tree comes alive)

### Example: A Polling Component Seed

```markdown
[poll] <tag:example.org,2026:poll/>
[user] <tag:example.org,2026:user/>

# Poll Component Ontology

## Entities
### Poll {=poll:Poll .Class label}
> A question with multiple choices.{comment}
Presents *choices* {+poll:choice ?prov:value} with optional custom text variant.

### Vote {=poll:Vote .Class label}
*Activity* {+prov:Entity ?subClassOf}
> A user's selection, linked to their account. {comment}
Records *user account* {+user:Account ?prov:wasAttributedTo}, the *poll* {+poll:Poll ?prov:wasDerivedFrom} and the chosen *value* {+rdf:Literal ?prov:value} and the *time* {+xsd:dateTime ?prov:generatedAtTime}.

## Activities 
### Cast Vote {=poll:CastVote .Class label}
*Activity* {+prov:Activity ?subClassOf}
*Uses* [Poll] {+poll:Poll ?prov:used}
*Associates with* [User Account] {+user:Account ?prov:wasAssociatedWith}
*Generates* [Vote] {+poll:Vote ?prov:generated}

# Example Poll

## Favorite Color? {=poll:favorite-color .poll:Poll label}
> Choose one of presented choices or type your own variant {comment}
Choices: [Red] {poll:choice}, [Blue] {poll:choice}, [Green] {poll:choice}
### Votes
*Vote 1* {=poll:votes/1 .poll:Vote label}: *Alice* {+user:account/234eed1139 ?prov:wasAttributedTo} answered to [Favorite Color?] {+poll:favorite-color ?prov:wasDerivedFrom} at [2026-10-13T08:43:33.757Z] {prov:generatedAtTime ^^xsd:dateTime}: **Red** {prov:value}.

```

An agent reads this seed and generates a complete, working polling component in seconds. The seed contains everything needed: the data model, the behavior, and a validation example.

### Why Seeds Matter

- **Portability**: A seed can be planted in any git-forest instance
- **Reproducibility**: The same seed produces the same component everywhere
- **Evolution**: Seeds can be forked, modified, and shared like Git repositories
- **AI-Native**: LLMs can read seeds and generate code that conforms to the specification

The seed is the **reproductive unit** of the forest — the means by which components propagate across environments.

---

## VIII. Real-World Ecosystems

Because the entire platform specification fits in roughly 10,000 tokens, and because each component is a few hundred lines of JavaScript plus an MD-LD ontology, the cost of building highly specific, local software has dropped to near zero. This makes it practical to build forests for communities and businesses that would never justify a "real" software project.

### The Family Forest

A family of four runs a forest on a $5 VPS (or a Raspberry Pi in the closet):

- **`notes/`** — shared family notes, grocery lists, travel plans
- **`recipes/`** — the family cookbook with photos and ingredient lists
- **`things/`** — a catalog of owned items with serial numbers and manuals
- **`gallery/`** — a private photo gallery with albums and tags
- **`calendar/`** — shared events, appointments, reminders

Each is a component. Each is owned by the family. Each is versioned in Git. When the kids grow up and move out, they fork the forest and take their portion with them. No data migration. No export scripts. Just `git clone`.

### The Coffee Shop Forest

A small coffee shop runs a forest on a laptop behind the counter:

- **`inventory/`** — bean stock, milk levels, cup counts
- **`suppliers/`** — contact info, order history, payment terms
- **`shifts/`** — staff scheduling with shift swaps
- **`recipes/`** — drink formulas with cost calculations
- **`customers/`** — loyalty program with purchase history

The owner edits `suppliers/index.md` in a text editor when a new vendor is added. The barista checks `inventory/` on their phone before ordering. The accountant reads the Git log to reconstruct the quarter. No SaaS subscription. No cloud dependency. No vendor lock-in.

### The School Forest

A small music school runs a forest on a VPS:

- **`content/`** — courses, modules, units, lesson plans
- **`catalog/`** — offers, pricing, Stripe integration
- **`video/`** — lesson videos with signed streaming URLs
- **`user/`** — student accounts with device linking
- **`waitlist/`** — prospective student signups

When a student purchases a course, the `catalog` component writes a receipt, and the `content` component serves the lessons. When the school adds a new course, the owner writes the curriculum in MD-LD and the platform renders it automatically.

### The Pattern

These examples seem "too simple" — and they are. That is the point. **Simple is good enough in 95% of cases.** The other 5% need Kubernetes; the 95% need a text editor, Git, and Node.js. Forest is for the 95%.

---

## IX. Deployment & Operations

### Quick Start

Requires only Node.js ≥ 22 and Git. Zero `npm` dependencies.

```bash
mkdir my-forest && cd my-forest
npx @davay/git-forest
```

This initializes a Git repository (writing a default `.gitignore` covering `.env*`, `users.json`, and `*.sock` if none exists), writes the deploy hooks, enforces append-only history on the origin, and starts the HTTP server on port 3000.

> **Dormant by default:** without `GIT_SECRET` the forest is an anonymous local workspace — no autonomic commits, no `/git` endpoint. Set `GIT_SECRET` and the forest gets a name: it breathes (auto-commits, sleep consolidation, boot healing) and accepts push-to-deploy.

### Internal Endpoints

The kernel exposes three control endpoints under `/_forest/`:

| Endpoint | Auth | Purpose |
|----------|------|---------|
| `GET /_forest/health` | none | Liveness probe — returns `OK` |
| `POST /_forest/reload` | `x-forest-token` | Hot-reload components; optional `x-forest-changed-dirs: a,b` for targeted reloads. Concurrent reloads are queued, never dropped. |
| `GET /_forest/status` | `x-forest-token` | JSON status: uptime, components, breath state, auth config |

`RELOAD_TOKEN` (or `GIT_SECRET`) goes in the `x-forest-token` header. Invalid tokens are rate-limited per client IP alongside failed `/git` auth attempts.

### Commits Are Deploys

Two hooks turn Git activity into zero-downtime reloads:

- **`post-commit`** — every local `git commit` that touches a component directory triggers a targeted reload. Edit code, commit, done — no restart, no push required. Commits that only touch root files are silent, and commits the kernel makes itself (breathing, sleep, heal) carry a `GIT_FOREST_AUTONOMIC` marker that makes the hook exit immediately — memory never triggers deploys.
- **`post-receive`** — `git push` to the forest's own `/git` endpoint deploys remotely, with the same targeted-reload logic.

Knowledge files (`.md` catalogs, posts, profiles) need no deploy at all — components read them from disk per request.

### Push-to-Deploy

git-forest *is* a Git server. You deploy by pushing directly to it:

```bash
git remote add forest https://user:GIT_SECRET@forest.mydomain.com/git/
git push forest main
```

The `post-receive` hook inspects the diff:
- **Component update**: Triggers a targeted, zero-downtime hot-swap of the specific worker process
- **Core update (`index.js`)**: Syntax-checked first (`node --check` as ESM) — a broken core is *not* restarted, so a bad push can't brick the deploy channel. Valid core updates trigger a graceful container restart (`kill -TERM 1`).

The `/git` origin enforces append-only history: `receive.denyNonFastForwards` and `receive.denyDeletes` are set at every boot, so force-pushes and branch deletions are rejected.

### Docker / Coolify

Run as a single stateful container with a persistent volume mounted to `/app`:

The repo ships a `Dockerfile` — or use this equivalent:

```dockerfile
FROM node:22-alpine
RUN apk add --no-cache git git-daemon curl

WORKDIR /opt/git-forest-seed
COPY index.js .gitignore ./
COPY public ./public
COPY templates /opt/git-forest-templates

WORKDIR /app
EXPOSE 3000

ENTRYPOINT ["sh", "-c", "\
    if [ ! -f 'index.js' ]; then \
        echo '[docker] 🌱 Empty volume detected. Seeding core files...'; \
        cp -r /opt/git-forest-seed/. . 2>/dev/null || true; \
    fi; \
    exec node index.js \
"]
```

The seed includes `public/` (the shared `mdld-parse.js` engine and `forest-styles.css` every template expects) but deliberately not `templates/` — they live at `/opt/git-forest-templates` inside the image, since every top-level directory with an `index.js` auto-mounts. Copy one in when you want it:

```bash
docker cp container:/opt/git-forest-templates/video /app/video   # then commit or reload
```

### Alternative Runtimes

The kernel is WinterTC-compatible — it runs on any JS engine that implements the server-side common API, not just Node. Verified with [Ant](https://antjs.org) (a ~9 MB runtime with its own engine):

- At boot the kernel **probes its own capabilities** — it attempts a real unix-socket HTTP request and, only if that fails, falls back to a raw `net`-socket proxy for component traffic. No runtime sniffing; an engine that gains socket support just works.
- Components inherit the parent's runtime via `process.execPath` — override with `FOREST_NODE_BIN` if needed.
- `Dockerfile.ant` ships a ~36 MB Alpine image (static musl Ant binary + git) vs ~200 MB for the Node image — same seed, same volume semantics, same behavior.

```bash
docker build -f Dockerfile.ant -t git-forest-ant .
docker build -f Dockerfile.ant --build-arg ANT_TARGET=linux-x64-musl -t git-forest-ant .
```

### Environment Variables

| Variable | Default | Purpose |
|----------|---------|---------|
| `PORT` | `3000` | HTTP server port |
| `GIT_SECRET` | (none) | Git identity — enables `/git` push-to-deploy AND autonomic breathing; unset = dormant |
| `AUTH_SECRET` | (random) | HMAC key for device identity signing |
| `AUTH_COOKIE_NAME` | `forest_session` | Device identity cookie name |
| `AUTH_MAX_AGE_DAYS` | `90` | Device cookie lifetime |
| `AUTH_RENEWAL_WINDOW_DAYS` | `30` | Renew cookie when this close to expiry |
| `TRUST_PROXY` | `0` | Trust `X-Forwarded-For` (uses the *rightmost* hop — set `1` behind Caddy/Traefik) |
| `FRAME_ANCESTORS` | `'self' http://localhost:* https://localhost:*` | Space-separated origins allowed to embed the site (CSP `frame-ancestors`) |
| `RELOAD_TOKEN` | (random) | Token for `POST /_forest/reload` and `GET /_forest/status` |
| `GIT_BACKUP_URL` | (none) | Remote Git URL for periodic backup pushes |
| `GIT_HTTP_BACKEND` | (auto-detected) | Path to `git-http-backend` binary |
| `FOREST_BREATH_MS` | `20000` | Breathing interval (milliseconds) |
| `FOREST_SLEEP_AFTER_MS` | `120000` | Enter sleep after this quiet period |
| `FOREST_DEEP_SLEEP_AFTER_MS` | `600000` | Enter deep sleep after this quiet period |
| `FOREST_RATE_LIMIT_MAX` | `5` | Max failed auth/token attempts per IP per window |
| `FOREST_RATE_LIMIT_WINDOW_MS` | `60000` | Rate limit window (milliseconds) |
| `FOREST_RATE_LIMIT_CLEANUP_MS` | `60000` | Stale rate-limit bucket sweep interval |
| `FOREST_COMPONENT_BOOT_TIMEOUT_MS` | `15000` | Max wait for a component socket before giving up |
| `FOREST_COMPONENT_RESTART_DELAY_MS` | `3000` | Delay before restarting a crashed component |
| `FOREST_COMPONENT_CLEANUP_DELAY_MS` | `5000` | Grace period before unlinking a swapped-out socket |
| `FOREST_COMPONENT_SIGKILL_MS` | `0` | SIGKILL old component after this grace (0 = never) |
| `FOREST_PROXY_MAX_SOCKETS` | `128` | Max concurrent keep-alive sockets to components |
| `FOREST_PROXY_TIMEOUT_MS` | `0` | Upstream component timeout (0 = off — set carefully, kills long-lived SSE/tunnels) |
| `FOREST_BACKUP_INITIAL_DELAY_MS` | `10000` | Delay before first backup sync |
| `FOREST_BACKUP_INTERVAL_MS` | `300000` | Backup sync interval |
| `FOREST_SHUTDOWN_TIMEOUT_MS` | `5000` | Graceful shutdown drain timeout |
| `FOREST_NODE_BIN` | `process.execPath` | Runtime binary used to spawn components |

---

## X. Security & Resilience

### The Seven Shields

1. **Autonomic Git Management**: The kernel breathes changes into Git history automatically. Components write files; the forest commits them. No race conditions, no lock files, no coordination overhead.

2. **Strict Static Boundary**: The `public/` directory is physically isolated. Path traversal is blocked twice — segment validation after URI decoding, plus a `realpath` containment check that rejects symlinks escaping `public/`. Dotfiles (`.env`, `.git`, `.DS_Store`) are refused by name.

3. **Timing-Safe Auth**: `GIT_SECRET`, `RELOAD_TOKEN`, and the device-cookie HMAC are all compared via `crypto.timingSafeEqual` (tokens are hash-normalized first, so wrong-length guesses compare cleanly instead of erroring). Failed `/git` auth and invalid `x-forest-token` guesses share a per-IP rate limiter; credential-less git probes don't count.

4. **Hardened Swaps**: A component that fails socket readiness is killed before it ever enters the router — the previous version keeps serving. Core `index.js` pushes are syntax-checked in the `post-receive` hook before `kill -TERM 1`, so a broken core can't brick the deploy channel.

5. **Self-Healing State**: On boot, the kernel auto-commits tracked file modifications to restore push-to-deploy capability, while ignoring untracked Soil to protect Git history. `users.json` deletions clear the identity map; parse errors are logged and the last good map is kept.

6. **Stateless Identity (FIP)**: Device identity is an HMAC-SHA256-signed httpOnly cookie verified at the edge — no session stores, no JWTs. Identity is only resolved for requests that actually reach a component; static files, `/git`, and `/_forest/*` never issue cookies. Kernel and component `Set-Cookie` headers are merged, not clobbered.

7. **Filesystem Mycelium**: User identity flows through the kernel's in-memory map, fed by `fs.watch` on `/users.json`. Zero network overhead for identity resolution — and the same `identityHeaders()` feeds both the HTTP proxy and WebSocket upgrades.

### The Threat Model

Be honest about what the membrane is: Unix sockets route and isolate *processes*, but components are **authored, trusted code** — they run as the same user with the full environment (including `GIT_SECRET`, `AUTH_SECRET`, `RELOAD_TOKEN`). The kernel's protections defend the *edge* — anonymous internet traffic, brute-force, traversal, deploy accidents — not you from your own components.

git-forest assumes:
- **You own the container**: Physical or virtual access means full control (as it should be)
- **The network is hostile**: All external input is validated, auth is timing-safe and rate-limited, the git origin is append-only
- **Components are yours**: Write them like you write your own code — they can read anything you can
- **Git is the source of truth**: If the filesystem is corrupted, Git history can restore it

---

## XI. The Declaration

We hold these truths to be self-evident:

1. **Software should be owned**, not rented. When you deploy to a platform you do not control, you are a tenant, not an owner.

2. **Complexity should be earned**, not imposed. Every abstraction layer should justify its existence. Most do not.

3. **The filesystem is the universal interface**. Plain text is readable by humans, parseable by machines, and diffable by Git. It is the most successful data format in history.

4. **Autonomy requires autonomic systems**. Software that requires constant human intervention is not sovereign. Software that tends itself is.

5. **Seeds should be portable**. A component specification should be reproducible anywhere, by anyone, without proprietary toolchains.

6. **Identity should be local**. Devices authenticate themselves; people identify themselves. Neither requires a third party.

7. **Simplicity is sufficient**. For 95% of use cases, a text editor, Git, and Node.js are enough. The other 5% have bigger problems than tooling.

8. **Knowledge compounds**. When code and semantics are co-expressed, the system becomes more valuable over time, not less.

`git-forest` is not a revolution. It is a return — to a time when software was small, understandable, and owned by the people who ran it.

You are not building software. You are planting a forest.

---

*Plant the seed. Watch the forest grow.* 🌲