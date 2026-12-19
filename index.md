[d] <https://github.com/davay42/>
[gf] <d:git-forest/>

# git-forest {=gf: .prov:Organization label}

> A zero-dependency Node.js runtime where the filesystem is the database, directories are autonomous agents, and Git is the arrow of time. {comment}

A forest is a sovereign knowledge ecosystem. It runs on a shared filesystem substrate, grows as a Git repository, and is composed of autonomous software agents — directories containing an `index.js` — that coordinate through files and converse with visitors through HTTP.

Every forest is unique. What makes them forests is a shared kernel — a single Node.js process with no dependencies that provides the membrane, the memory, the identity, and the lifecycle. Everything else — the components, the ontologies, the knowledge — belongs to the author.

## Author & Purpose

Made by **davay42** {+d: .prov:Person ?prov:actedOnBehalfOf label} as a personal project exploring sovereign, self-describing software. The kernel exists to make software **ownable, understandable, and evolvable** — the kind of system a single person can read, run, and grow without permission from anyone.

> To provide a minimal, extensible runtime that enables the creation of self-describing knowledge ecosystems. The kernel is not an application — it is a substrate on which applications grow as composed agents. {gf:purpose}

## The Kernel Agent {=gf:kernel .prov:SoftwareAgent label}

The kernel is the foundational agent for the forest of any kind of digital [organization] {+prov:Organization ?prov:actedOnBehalfOf}. It is a single Node.js process with zero dependencies, implemented in [./index.js](./index.js). It wakes up, heals its Git state, discovers its [components] {+prov:SoftwareAgent ?gf:kernel/discovers}, and begins listening on the configured port. From that moment, it performs four kinds of work — continuously, rhythmically, without being asked. The author assigns [Roles] {=prov:Role ?prov:hadRole} to the Agent.

## Role {=prov:Role .Class label}

A role is the kernel's unit of promised work — a contract, not a callback. Every role declares five facts and one plan: a [trigger] {+gf:hasTrigger .rdf:Property ?domain} that calls it into being, a [path] {+gf:hasPath .rdf:Property ?domain} where it lives, the [input] {+gf:expectsInput .rdf:Property ?domain} it reads, the [output] {+gf:generatesOutput .rdf:Property ?domain} it produces, a [prerequisite] {+gf:requiresPrerequisite .rdf:Property ?domain} that must already hold, and an [implementation plan] {=prov:hadPlan .rdf:Property ?domain} — a [Plan] {=prov:Plan ?range} carrying its condensed instructions as a [value] {+prov:value .rdf:Property ?domain}.

These facts are not conventions — they are enforced. The [Role Contract] {=gf:RoleContractShape .sh:NodeShape label} makes the contract executable: every [Role] {+prov:Role ?sh:targetClass} must carry a [trigger] {+#trigger ?sh:property sh:name label}, a [path] {+#path ?sh:property sh:name label}, some [inputs] {+#inputs ?sh:property sh:name label}, some [outputs] {+#outputs ?sh:property sh:name label}, some [prerequisites] {+#prerequisites ?sh:property sh:name label} and a single [plan] {+#plan ?sh:property sh:name label} — and each obligation is a rule with teeth:

> Ensures every declared Role has a complete, logical contract without being overly rigid. {comment}

First rule is called **Trigger Rule** {=#trigger .sh:PropertyShape label} and it requires at least [1] {sh:minCount ^^xsd:integer} [string] {+xsd:string ?sh:datatype} value as its [trigger] {+gf:hasTrigger ?sh:path} path - what makes the role activate. If no trigger is provided, we say *Role must have at least one trigger* {sh:message}.

**Path Rule** {=#path .sh:PropertyShape label} requires exactly [1] {sh:minCount sh:maxCount ^^xsd:integer} [string] {+xsd:string ?sh:datatype} value for the [path] {+gf:hasPath ?sh:path} — where the role lives in the forest, a single unambiguous location, written as `file#symbol` so the spec names the implementing function rather than a line number that drifts on every edit. If the path is missing or doubled, we say *Role must have a path* {sh:message}. 

**Input Rule** {=#inputs .sh:PropertyShape label} requires at least [1] {sh:minCount ^^xsd:integer} [string] {+xsd:string ?sh:datatype} values for the [input] {+gf:expectsInput ?sh:path} — what the role reads before it can act. A role that expects nothing is a role that can't be fed. If inputs are absent, we say *Role must describe its inputs* {sh:message}. 

**Output Rule** {=#outputs .sh:PropertyShape label} requires at least [1] {sh:minCount ^^xsd:integer} [string] {+xsd:string ?sh:datatype} value for the [output] {+gf:generatesOutput ?sh:path} — what the role produces for the forest to consume. If outputs are absent, we say *Role must describe its outputs* {sh:message}. 

**Prerequisite Rule** {=#prerequisites .sh:PropertyShape label} requires at least [1] {sh:minCount ^^xsd:integer} [string] {+xsd:string ?sh:datatype} values for the [prerequisite] {+gf:requiresPrerequisite ?sh:path} — what must already be true before the role may fire. If prerequisites are absent, we say *Role must describe its prerequisites* {sh:message}. 

**Plan Rule** {=#plan .sh:PropertyShape label} requires exactly [1] {sh:minCount sh:maxCount ^^xsd:integer} instance of a [Plan] {+prov:Plan ?sh:class} on the [hadPlan] {+prov:hadPlan ?sh:path} path — one role, one plan, no ambiguity about how the work is carried out. If the plan is missing or doubled, we say *Role must have exactly one implementation plan* {sh:message}.

### Plan Shape {=gf:PlanShape .sh:NodeShape label}

> Ensures every declared Plan has a complete, logical contract without being overly rigid. {comment}

The same discipline binds plans: every [Plan] {+prov:Plan ?sh:targetClass} must have a **value** {=#value .sh:PropertyShape ?sh:property sh:name label}. **Value Rule** {=#value .sh:PropertyShape label} requires exactly [1] {sh:minCount sh:maxCount ^^xsd:integer} [string] {+xsd:string ?sh:datatype} value on the [value] {+prov:value ?sh:path} path — a plan without its condensed instructions is a promise without content. If the value is missing or doubled, we say *Plan must have a single prov:value* {sh:message}. 

### Followed By Role {=gf:followedByRole .rdf:Property label}
> The successor link in an agent's role ring — the next role follows the current one, and each act's ring closes back on itself. {comment}

### Preceded By Role Path {=gf:invFollowedByRole label}
> Inverse view of followedByRole — SHACL paths resolve outgoing quads only, so this named path is the sole way a shape can count a role's predecessors. {comment}
[followedByRole] {+gf:followedByRole ?sh:inversePath}

### Role Chain Shape {=gf:RoleChainShape .sh:NodeShape label}
> Every Role sits on a closed ring: exactly one successor and exactly one predecessor, both always Roles. Finite out-degree-1 graphs are unions of rings — this contract makes each role's ring membership a shape violation, not a script finding. {comment}
Beyond the five facts, every [Role] {+prov:Role ?sh:targetClass} must also sit on a ring — it declares its [Followed By Role] {+gf:RoleFollowedBy ?sh:property} successor and, through the inverse path, its [Preceded By Role] {+gf:RolePrecededBy ?sh:property} predecessor:

**Role Followed By** {=gf:RoleFollowedBy .sh:PropertyShape label}
> The role's one successor in the ring — exactly one, always a Role. {comment}
[followedByRole] {+gf:followedByRole ?sh:path} exactly `1` {sh:minCount sh:maxCount ^^xsd:integer} [role] {+prov:Role ?sh:class} [iri] {+sh:IRI ?sh:nodeKind} projected as [followedByRole] {sh:name} *A role must lead somewhere — exactly one successor — {$focusNode}* {sh:message}.

**Role Preceded By** {=gf:RolePrecededBy .sh:PropertyShape label}
> The role's one predecessor in the ring — exactly one, always a Role. {comment}
[invFollowedByRole] {+gf:invFollowedByRole ?sh:path} exactly `1` {sh:minCount sh:maxCount ^^xsd:integer} [role] {+prov:Role ?sh:class} [iri] {+sh:IRI ?sh:nodeKind} projected as [precededByRole] {sh:name} *A role must be reached — exactly one predecessor — {$focusNode}* {sh:message}.

### Followed By Role Subject Shape {=gf:FollowedByRoleSubjectShape .sh:NodeShape label}
> Only Roles may speak in the ring — anything emitting followedByRole must itself be a Role, so no outsider can pad a role's predecessor count. {comment}
[followedByRole subjects] {+gf:followedByRole ?sh:targetSubjectsOf}
[role] {+prov:Role ?sh:class}

---

## Act I: Meeting the World

> Before the kernel can do anything, visitors must reach it.

The [kernel] {=gf:kernel} speaks four protocols and decides, for every incoming byte, where it goes. By default it serves [static files] {+gf:kernel/serveStatic ?prov:hadRole} from public/ directory and works as [git backend] {+gf:kernel/gitBackend ?prov:hadRole} so it can instantly be used for [component routing] {+gf:kernel/routeToComponent ?prov:hadRole}, [websocket] {+gf:kernel/wsUpgrade ?prov:hadRole}. The ring of arrival turns here: [serving static files] {=gf:kernel/serveStatic} is the [kernel's] {+gf:kernel !prov:hadRole} first duty, by [git backend] {=gf:kernel/gitBackend ?gf:followedByRole} as [origin keeper] {+gf:kernel !prov:hadRole}, by [component routing] {=gf:kernel/routeToComponent ?gf:followedByRole} as [usher] {+gf:kernel !prov:hadRole}, by [websocket upgrade] {=gf:kernel/wsUpgrade ?gf:followedByRole} as [long-conn keeper] {+gf:kernel !prov:hadRole}, and back to [serving static files] {=gf:kernel/serveStatic ?gf:followedByRole}.

### Serve Static Content Role {=gf:kernel/serveStatic .prov:Role label}
> Serves files from the `public/` directory as the forest's ground cover. {comment}

[GET /{path}] {gf:hasTrigger}
[./index.js#serveStatic] {gf:hasPath}
[File path from URL] {gf:expectsInput}
[File content with MIME type] {gf:generatesOutput}
[File exists in public/ and path is not a blocked name (.git, .env, .DS_Store)] {gf:requiresPrerequisite}

~~~~~~md {+#plan .prov:Plan ?prov:hadPlan prov:value}
1. Parse URL path, decode URI, strip leading slashes
2. Join with PUBLIC_DIR, validate result starts with PUBLIC_DIR
3. Reject segments in blocked names list (.git, .env*, .DS_Store)
4. stat() the file; if directory, try index.html inside
5. realpath() the target and PUBLIC_DIR; reject if the resolved path
   escapes PUBLIC_DIR (symlink containment)
6. Read content, determine MIME type from extension
7. Return 200 with Content-Type header — never issues device cookies;
   static files stay cacheable
8. At root path with no index: return fallback landing page
9. Elsewhere: return 404
~~~~~~

### Route to Component Role {=gf:kernel/routeToComponent .prov:Role label}
> Routes requests to the appropriate component agent based on URL prefix or subdomain. {comment}

[ANY /{component}/* or {component}.domain.com/*] {gf:hasTrigger}
[./index.js#proxyToComponent] {gf:hasPath}
[Full HTTP request with injected x-forest-device-id and x-forest-user-id headers] {gf:expectsInput}
[Component's HTTP response streamed back to visitor] {gf:generatesOutput}
[Component exists with running process on Unix socket] {gf:requiresPrerequisite}

~~~~~~md {+#plan .prov:Plan ?prov:hadPlan prov:value}
1. Extract component name from first path segment or subdomain
2. Look up component in the components Map
3. If path matches component exactly without trailing slash, 301 redirect
4. Strip component prefix from the *normalized* URL pathname (never the
   raw req.url — routed path and forwarded path must agree)
5. Inject identity headers from kernel state via identityHeaders()
   (x-forest-device-id always, x-forest-user-id when mapped)
6. Create proxy request to component's Unix socket (raw net fallback on
   engines without socketPath client support); optional upstream timeout
   via FOREST_PROXY_TIMEOUT_MS
7. Merge kernel Set-Cookie with component Set-Cookie — never clobber
8. Stream response back to visitor; destroy proxy request if client
   disconnects mid-flight
9. On socket error, return 502 Bad Gateway
~~~~~~

### Handle Git HTTP Backend Role {=gf:kernel/gitBackend .prov:Role label}
> Acts as a Git smart HTTP server for push-to-deploy and cloning. {comment}

[ANY /git/*] {gf:hasTrigger}
[./index.js#handleGit] {gf:hasPath}
[Git protocol HTTP request with optional Basic auth] {gf:expectsInput}
[Git protocol HTTP response with correct CGI headers] {gf:generatesOutput}
[Valid Basic auth credentials if GIT_SECRET is set] {gf:requiresPrerequisite}

~~~~~~md {+#plan .prov:Plan ?prov:hadPlan prov:value}
1. Match only path === '/git' or '/git/*' — never '/github.png' etc.
2. Check shared per-IP rate limiter (same bucket as invalid
   x-forest-token guesses); 429 when exhausted
3. If GIT_SECRET set, validate Basic auth with timing-safe comparison;
   credential-less probes get 401 but are NOT counted as failures
4. On failure, record attempt and return 401/403
5. Build environment: GIT_PROJECT_ROOT, GIT_DIR, PATH_INFO, REMOTE_USER
6. Spawn git-http-backend process; spawn error → 502, never kernel crash
7. Pipe request body for POST requests (chunked pushes included);
   client close kills the child
8. Buffer stdout until \r\n\r\n separator
9. Parse CGI headers, extract Status code
10. Write headers to visitor, stream remaining output
~~~~~~

### Handle WebSocket Upgrade Role {=gf:kernel/wsUpgrade .prov:Role label}
> Upgrades connections to WebSocket and proxies bidirectional data to component sockets. {comment}

[UPGRADE /{component}/*] {gf:hasTrigger}
[./index.js#setupWebSocketUpgrade] {gf:hasPath}
[HTTP upgrade request with WebSocket headers] {gf:expectsInput}
[Bidirectional WebSocket data stream] {gf:generatesOutput}
[Component exists and accepts connections] {gf:requiresPrerequisite}

~~~~~~md {+#plan .prov:Plan ?prov:hadPlan prov:value}
1. Resolve component from first path segment; 404 + destroy if absent
2. Reject cross-host Origin headers (CSWSH guard); absent Origin allowed
3. Process identity for non-internal requests (device cookie verified,
   x-forest-* headers stripped of client spoofs)
4. Connect to component's Unix socket
5. On connect: reconstruct HTTP upgrade request with stripped path,
   re-emitting identity headers exactly once via identityHeaders()
   (device id + user id — same enrichment as HTTP proxy)
6. Write reconstructed request and any buffered head data
7. Pipe visitor socket ↔ component socket bidirectionally
8. Handle errors on either side by cleaning up the other
~~~~~~

---

## Act II: Knowing Who and What

Every conversation needs a subject. The ring of knowing turns here: [identity processing] {=gf:kernel/processIdentity} is the [kernel's] {+gf:kernel !prov:hadRole} greeting, by [watching the device map] {=gf:kernel/watchDeviceMap ?gf:followedByRole} as [cartographer] {+gf:kernel !prov:hadRole}, by [Git breathing] {=gf:kernel/breatheGit ?gf:followedByRole} as [chronicler] {+gf:kernel !prov:hadRole}, by [kernel introspection] {=gf:kernel/introspect ?gf:followedByRole} as [mirror] {+gf:kernel !prov:hadRole}, and back to [identity processing] {=gf:kernel/processIdentity ?gf:followedByRole}.

### Process Identity Role {=gf:kernel/processIdentity .prov:Role label}
> Issues and validates device identity cookies using HMAC-SHA256 signatures. {comment}

[Every non-internal HTTP request] {gf:hasTrigger}
[./index.js#processIdentity] {gf:hasPath}
[Incoming cookie header or absence thereof] {gf:expectsInput}
[Set-Cookie header with signed token if needed, x-forest-device-id on request] {gf:generatesOutput}
[None — runs on every request] {gf:requiresPrerequisite}

~~~~~~md {+#plan .prov:Plan ?prov:hadPlan prov:value}
1. Extract forest_session cookie via anchored regex (cookie name is
   regex-escaped; only matches at start or after ';')
2. If present, split into deviceId.issuedAt.signature
3. Recompute HMAC-SHA256 with AUTH_SECRET
4. Compare with timingSafeEqual — reject on mismatch
5. If valid, check if issuedAt is older than MAX_AGE_DAYS
6. If no valid device, generate new 16-byte random deviceId
7. If renewal needed (last RENEWAL_WINDOW_DAYS of lifetime), build new
   token and set Set-Cookie with HttpOnly, SameSite=Lax, conditional
   Secure, Max-Age
8. Attach forestDeviceId to request object
9. Lazy: only invoked when a request is actually proxied to a component —
   static files, /git and /_forest/* never pay for identity
~~~~~~

### Watch Device Map Role {=gf:kernel/watchDeviceMap .prov:Role label}
> Monitors users.json at the forest root and reloads the device→user mapping into the [device-user mapping] {+gf:kernel/deviceMap .prov:Entity label} entity. {comment}

[Boot-time setup + fs.watch on ROOT directory] {gf:hasTrigger}
[./index.js#watchDeviceMap] {gf:hasPath}
[users.json file contents] {gf:expectsInput}
[Updated in-memory deviceUserMap] {gf:generatesOutput}
[None] {gf:requiresPrerequisite}

~~~~~~md {+#plan .prov:Plan ?prov:hadPlan prov:value}
1. At boot: load users.json, parse JSON, populate deviceUserMap;
   missing file clears the map
2. Set up fs.watch on ROOT (works even if file doesn't exist yet)
3. On event with filename 'users.json': wait 100ms for write flush
4. Reload: read file, parse JSON, clear and repopulate map
5. On parse error, log warning but keep existing map
~~~~~~

### Breathe Git Changes Role {=gf:kernel/breatheGit .prov:Role label}
> Autonomically commits filesystem changes to Git history on a 5-second cycle. {comment}

[Internal interval every BREATH_MS (default 20000ms), only when GIT_SECRET is set] {gf:hasTrigger}
[./index.js#startBreathing] {gf:hasPath}
[Current git working directory state] {gf:expectsInput}
[Git commit with semantic message describing changes, tagged GIT_FOREST_AUTONOMIC=1] {gf:generatesOutput}
[GIT_SECRET configured (AUTONOMOUS_GIT) and dirty git status detected] {gf:requiresPrerequisite}

~~~~~~md {+#plan .prov:Plan ?prov:hadPlan prov:value}
1. Re-entrancy guard: skip tick if previous breath still running
2. Run git status --porcelain
3. If dirty: set sleepState to 'awake', reset activity timer, increment breathCount
4. Run git add -A
5. Run git diff --staged --name-only
6. If no staged files, return
7. Analyze file paths to derive semantic commit message:
   - Code changes (index.js) → "deploy {components}"
   - Knowledge changes (*.md) → "{components} knowledge"
   - User changes (users/) → "user {name}" or "{count} users"
   - Combine segments with " · "
8. Run git commit -m with derived message, env GIT_FOREST_AUTONOMIC=1 so
   the post-commit hook knows this is memory, not a deploy
9. Increment commitCount, log the breath
~~~~~~

### Introspect Role {=gf:kernel/introspect .prov:Role label}
> Enters sleep states during quiet periods, consolidating changes and running maintenance. {comment}

[Internal trigger after SLEEP_AFTER_MS (2min) or DEEP_SLEEP_AFTER_MS (10min)] {gf:hasTrigger}
[./index.js#introspect] {gf:hasPath}
[Quiet duration since last activity] {gf:expectsInput}
[Consolidated git state, optional deep maintenance] {gf:generatesOutput}
[Sufficient quiet period elapsed] {gf:requiresPrerequisite}

~~~~~~md {+#plan .prov:Plan ?prov:hadPlan prov:value}
1. Log introspect entry with uptime, breath count, commit count
2. Run git status --porcelain
3. If dirty, add and commit "chore: sleep consolidation"
4. Run git gc --auto for routine collection
5. If GIT_BACKUP_URL configured, call syncToBackup
6. If deep sleep: run git reflog expire and git repack
7. Log uptime for each active component
~~~~~~

---

## Act III: Growing the Forest

[kernel] {=gf:kernel} grows its canopy not by deployment but by discovery. The ring of growth turns here: [the reload] {=gf:kernel/reload} is the [kernel's] {+gf:kernel !prov:hadRole} scout, by [component swap] {=gf:kernel/swapComponent ?gf:followedByRole} as [arborist] {+gf:kernel !prov:hadRole}, by [Git hook ensure] {=gf:kernel/ensureGitHook ?gf:followedByRole} as [groundskeeper] {+gf:kernel !prov:hadRole}, by [Git state healing] {=gf:kernel/healGitState ?gf:followedByRole} as [physician] {+gf:kernel !prov:hadRole}, and back to [the reload] {=gf:kernel/reload ?gf:followedByRole}.

### Swap Component Role {=gf:kernel/swapComponent .prov:Role label}
> Spawns a new component process, waits for readiness, then hot-swaps the router. {comment}

[Internal trigger from reload or initial boot] {gf:hasTrigger}
[./index.js#swapComponent] {gf:hasPath}
[Component directory path with valid index.js] {gf:expectsInput}
[Running component process on Unix socket, router updated] {gf:generatesOutput}
[Component directory exists with index.js] {gf:requiresPrerequisite}

~~~~~~md {+#plan .prov:Plan ?prov:hadPlan prov:value}
1. Unlink any stale socket at target path
2. Generate unique socket path: /tmp/forest-{name}-{timestamp}.sock
3. Spawn node process with SOCKET_PATH, COMPONENT_NAME, COMPONENT_DIR,
   FOREST_CORE_PORT as environment (full process.env — components are
   trusted authored code)
4. Attach exit handler: on non-zero exit, restart after
   COMPONENT_RESTART_DELAY_MS (3s)
5. Poll socket with exponential backoff (50ms → 1s cap,
   COMPONENT_BOOT_TIMEOUT_MS 15s timeout)
6. On each attempt: check file exists, try net.connect, resolve on 'connect'
7. If not ready: kill process (SIGKILL), log failure, return — old
   component keeps serving, swap is atomic
8. Add to components Map with socketPath, proc, startTime
9. SIGTERM old process if exists; unlink old socket after
   COMPONENT_CLEANUP_DELAY_MS (5s); optional SIGKILL after
   COMPONENT_SIGKILL_MS
~~~~~~

### Reload Components Role {=gf:kernel/reload .prov:Role label}
> Triggers a hot-reload of component agents, either targeted or full scan. {comment}

[POST /_forest/reload] {gf:hasTrigger}
[./index.js#performReload] {gf:hasPath}
[x-forest-token header, optional x-forest-changed-dirs header] {gf:expectsInput}
[200 text response, async reload in background] {gf:generatesOutput}
[Valid token in x-forest-token header] {gf:requiresPrerequisite}

~~~~~~md {+#plan .prov:Plan ?prov:hadPlan prov:value}
1. Validate token via isValidInternalToken (hash-normalized
   timing-safe compare against RELOAD_TOKEN or GIT_SECRET)
2. If invalid, return 403 — invalid tokens also count toward the
   per-IP rate limiter shared with /git auth
3. Parse x-forest-changed-dirs header for targeted list
4. Return 200 immediately
5. In background: if a reload is already running, merge this request
   into a queued reload ('all' wins over targeted) instead of dropping it
6. Scan ROOT directory for component folders
7. For each new/changed component, call swapComponent
8. For each removed component, call killComponent
9. Drain the queue if one was merged, then log completion
~~~~~~

### Ensure Git Hook Role {=gf:kernel/ensureGitHook .prov:Role label}
> Writes the post-receive and post-commit hooks that turn Git activity into deploys. {comment}

[Boot sequence, after git init/clone] {gf:hasTrigger}
[./index.js#ensureGitHook] {gf:hasPath}
[Current RELOAD_TOKEN and PORT values] {gf:expectsInput}
[.git/hooks/post-receive and .git/hooks/post-commit scripts with embedded token and port] {gf:generatesOutput}
[Git repository exists with .git/hooks directory] {gf:requiresPrerequisite}

~~~~~~md {+#plan .prov:Plan ?prov:hadPlan prov:value}
1. Ensure .git/hooks directory exists
2. Bake coreURL = http://localhost:{PORT} and RELOAD_TOKEN into both scripts
3. post-receive: read oldrev/newrev/refname from stdin
   - Skips branch deletions and non-main/master pushes
   - On first push: trigger full reload via curl
   - If index.js changed: write it to a .mjs temp file and node --check it;
     only on success kill PID 1 (container restart) — a broken core never
     bricks the deploy channel
   - Otherwise: extract top-level dirs, keep only those containing
     index.js at newrev (root files are not components), trigger targeted
     reload
4. post-commit: local commits are local deploys
   - Exit immediately when GIT_FOREST_AUTONOMIC=1 (kernel's own commits)
   - Diff HEAD@{1}..HEAD, keep only paths inside directories whose
     top-level dir contains index.js at HEAD, ping targeted reload
   - Root-file-only commits are silent; index.js-only commits print a
     restart notice instead of reloading
5. Write both scripts with mode 0o755
6. Set receive.denyNonFastForwards and receive.denyDeletes — the origin
   is append-only: force-push and branch deletion are rejected
~~~~~~

### Heal Git State Role {=gf:kernel/healGitState .prov:Role label}
> On boot, auto-commits tracked file modifications to restore push-to-deploy. {comment}

[Boot sequence, before component spawn, only when GIT_SECRET is set] {gf:hasTrigger}
[./index.js#healGitState] {gf:hasPath}
[Git working directory state] {gf:expectsInput}
[Commit of tracked file changes if dirty, tagged GIT_FOREST_AUTONOMIC=1] {gf:generatesOutput}
[Git repository exists and AUTONOMOUS_GIT enabled] {gf:requiresPrerequisite}

~~~~~~md {+#plan .prov:Plan ?prov:hadPlan prov:value}
1. Run git status --porcelain
2. If clean, return early
3. Run git add -u (only tracked files)
4. Run git diff --staged --name-only
5. If staged changes exist, commit "chore: auto-heal tracked files after boot"
6. If only untracked files, leave uncommitted to protect history
~~~~~~

---

## Act IV: Breathing and Resting

[Kernel] {=gf:kernel} also lives on a rhythm no visitor ever triggers — but only when it has a name. The ring of vigil turns here: [health check] {=gf:kernel/health} is the [kernel's] {+gf:kernel !prov:hadRole} pulse, by [status report] {=gf:kernel/status ?gf:followedByRole} as [herald] {+gf:kernel !prov:hadRole}, by [backup sync] {=gf:kernel/syncBackup ?gf:followedByRole} as [archivist] {+gf:kernel !prov:hadRole}, by [graceful shutdown] {=gf:kernel/gracefulShutdown ?gf:followedByRole} as [farewell] {+gf:kernel !prov:hadRole}, and back to [health check] {=gf:kernel/health ?gf:followedByRole}. Without `GIT_SECRET` the forest is dormant — an anonymous local workspace where Git stays manual, `/git` stays disabled, and the boot log says so. Being a named, pushable origin is what makes a forest worth remembering; breathing is a consequence of identity, not a dev-mode toggle.

### Check Health Role {=gf:kernel/health .prov:Role label}
> Returns a simple health check response for monitoring systems. {comment}

[GET /_forest/health] {gf:hasTrigger}
[./index.js#handleInternalEndpoints] {gf:hasPath}
[None] {gf:expectsInput}
[200 OK text response] {gf:generatesOutput}
[None] {gf:requiresPrerequisite}

~~~~~~md {+#plan .prov:Plan ?prov:hadPlan prov:value}
1. Return 200 with Content-Type text/plain and body "OK"
~~~~~~

### Report Status Role {=gf:kernel/status .prov:Role label}
> Returns detailed forest status as JSON for monitoring and debugging. {comment}

[GET /_forest/status] {gf:hasTrigger}
[./index.js#handleInternalEndpoints] {gf:hasPath}
[x-forest-token header] {gf:expectsInput}
[JSON with uptime, component info, breath state, auth status] {gf:generatesOutput}
[Valid token in x-forest-token header (RELOAD_TOKEN or GIT_SECRET)] {gf:requiresPrerequisite}

~~~~~~md {+#plan .prov:Plan ?prov:hadPlan prov:value}
1. Reject with 403 unless isInternalCall (valid x-forest-token)
2. Calculate uptime from startTime
3. Build component info map: socket path, PID, uptime per component
4. Build status object with: uptime, port, component count, git auth,
   proxy trust, git backend path, reload state, breath state/count,
   commit count, device-user mapping count
5. Return 200 with JSON body
~~~~~~

### Sync to Backup Role {=gf:kernel/syncBackup .prov:Role label}
> Pushes new commits to a configured remote backup repository. {comment}

[Initial delay after boot, then every BACKUP_INTERVAL_MS (default 5min)] {gf:hasTrigger}
[./index.js#syncToBackup] {gf:hasPath}
[Local git state vs backup remote state] {gf:expectsInput}
[Pushed commits to backup remote] {gf:generatesOutput}
[GIT_BACKUP_URL is set] {gf:requiresPrerequisite}

~~~~~~md {+#plan .prov:Plan ?prov:hadPlan prov:value}
1. Check if 'backup' remote exists via git remote get-url
2. If not, add it with git remote add backup {GIT_BACKUP_URL}
3. Count commits ahead: git rev-list --count backup/main..main
4. If count is 0, skip push
5. Run git push --set-upstream backup main
6. Log success or failure
~~~~~~

### Graceful Shutdown Role {=gf:kernel/gracefulShutdown .prov:Role label}
> Handles SIGTERM/SIGINT by closing the HTTP server and terminating all component processes. {comment}

[Process signal: SIGTERM or SIGINT] {gf:hasTrigger}
[./index.js#gracefulShutdown] {gf:hasPath}
[Signal type] {gf:expectsInput}
[Clean process exit after connections drain] {gf:generatesOutput}
[None — always runs on signal] {gf:requiresPrerequisite}

~~~~~~md {+#plan .prov:Plan ?prov:hadPlan prov:value}
1. Log signal received
2. Call server.close() to stop accepting new connections and begin drain
3. After a short grace (min 1s, capped by SHUTDOWN_TIMEOUT_MS), send
   SIGTERM to each component and unlink socket paths — components drain
   their own in-flight requests
4. Wait for active connections to finish
5. On completion, SIGTERM any remaining components and exit with code 0
6. Set fallback: if not drained in SHUTDOWN_TIMEOUT_MS, SIGTERM
   components and force exit(1)
~~~~~~

---

## Configuration {=gf:config .prov:Entity label}

> Every tunable the kernel reads from its environment, declared as a node in the forest's own graph — environment variables are knowledge, not trivia. {comment}

The [kernel] {=gf:kernel} does not guess its own settings — it reads them from the environment, and every knob it honors is declared below: its [HTTP port] {+gf:config/PORT ?gf:configuredBy}, [Git secret] {+gf:config/GIT_SECRET ?gf:configuredBy} that decides whether the forest has a name, [backup remote] {+gf:config/GIT_BACKUP_URL ?gf:configuredBy}, [auth secret] {+gf:config/AUTH_SECRET ?gf:configuredBy}, [cookie name] {+gf:config/AUTH_COOKIE_NAME ?gf:configuredBy}, [proxy trust] {+gf:config/TRUST_PROXY ?gf:configuredBy}, [reload token] {+gf:config/RELOAD_TOKEN ?gf:configuredBy}, [breath interval] {+gf:config/FOREST_BREATH_MS ?gf:configuredBy}, [sleep threshold] {+gf:config/FOREST_SLEEP_AFTER_MS ?gf:configuredBy}, [deep sleep threshold] {+gf:config/FOREST_DEEP_SLEEP_AFTER_MS ?gf:configuredBy}, [component boot timeout] {+gf:config/FOREST_COMPONENT_BOOT_TIMEOUT_MS ?gf:configuredBy}, [shutdown timeout] {+gf:config/FOREST_SHUTDOWN_TIMEOUT_MS ?gf:configuredBy}, [rate limit ceiling] {+gf:config/FOREST_RATE_LIMIT_MAX ?gf:configuredBy}, [rate limit window] {+gf:config/FOREST_RATE_LIMIT_WINDOW_MS ?gf:configuredBy} and [proxy socket pool] {+gf:config/FOREST_PROXY_MAX_SOCKETS ?gf:configuredBy}.

Each is a [Config Variable] {=gf:ConfigVar .Class label} carrying a **purpose** {+gf:purpose .rdf:Property ?domain} and a **default value** {=gf:defaultValue .rdf:Property ?domain} — declared once here, evaluated by shape, projected as data. Each variable is a [Config Variable] {=gf:ConfigVar .Class label} carrying a **purpose** {+gf:purpose .rdf:Property ?domain} and a **default value** {=gf:defaultValue .rdf:Property ?domain} — declared once here, evaluated by shape, projected as data.

### Endpoint & Git

**PORT** {=gf:config/PORT .gf:ConfigVar label} — `HTTP server port` {gf:purpose}, default `3000` {gf:defaultValue ^^xsd:integer}.
**GIT_BACKUP_URL** {=gf:config/GIT_BACKUP_URL .gf:ConfigVar label} — `remote Git URL for periodic backup pushes` {gf:purpose}, default `none` {gf:defaultValue}.

### Identity & Access

**GIT_SECRET** {=gf:config/GIT_SECRET .gf:ConfigVar label} — `Git identity: enables /git push-to-deploy AND autonomic breathing — unset = dormant anonymous workspace` {gf:purpose}, default `none` {gf:defaultValue}.
**AUTH_SECRET** {=gf:config/AUTH_SECRET .gf:ConfigVar label} — `HMAC key for device identity cookie` {gf:purpose}, default `random` {gf:defaultValue}.
**AUTH_COOKIE_NAME** {=gf:config/AUTH_COOKIE_NAME .gf:ConfigVar label} — `session cookie name` {gf:purpose}, default `forest_session` {gf:defaultValue}.
**AUTH_MAX_AGE_DAYS** {=gf:config/AUTH_MAX_AGE_DAYS .gf:ConfigVar label} — `device cookie lifetime in days` {gf:purpose}, default `90` {gf:defaultValue ^^xsd:integer}.
**AUTH_RENEWAL_WINDOW_DAYS** {=gf:config/AUTH_RENEWAL_WINDOW_DAYS .gf:ConfigVar label} — `renew cookie when this close to expiry` {gf:purpose}, default `30` {gf:defaultValue ^^xsd:integer}.
**TRUST_PROXY** {=gf:config/TRUST_PROXY .gf:ConfigVar label} — `trust X-Forwarded-For header (rightmost hop)` {gf:purpose}, default `0` {gf:defaultValue ^^xsd:integer}.
**FRAME_ANCESTORS** {=gf:config/FRAME_ANCESTORS .gf:ConfigVar label} — `space-separated origins allowed in CSP frame-ancestors` {gf:purpose}, default `'self' http://localhost:* https://localhost:*` {gf:defaultValue}.
**RELOAD_TOKEN** {=gf:config/RELOAD_TOKEN .gf:ConfigVar label} — `token for internal reload API calls` {gf:purpose}, default `random` {gf:defaultValue}.
**GIT_HTTP_BACKEND** {=gf:config/GIT_HTTP_BACKEND .gf:ConfigVar label} — `path to git-http-backend binary (auto-detected)` {gf:purpose}, default `auto` {gf:defaultValue}.

### Rhythm & Lifecycle

**FOREST_BREATH_MS** {=gf:config/FOREST_BREATH_MS .gf:ConfigVar label} — `Git breathing interval in milliseconds` {gf:purpose}, default `20000` {gf:defaultValue ^^xsd:integer}.
**FOREST_SLEEP_AFTER_MS** {=gf:config/FOREST_SLEEP_AFTER_MS .gf:ConfigVar label} — `quiet period before sleep consolidation` {gf:purpose}, default `120000` {gf:defaultValue ^^xsd:integer}.
**FOREST_DEEP_SLEEP_AFTER_MS** {=gf:config/FOREST_DEEP_SLEEP_AFTER_MS .gf:ConfigVar label} — `quiet period before deep sleep` {gf:purpose}, default `600000` {gf:defaultValue ^^xsd:integer}.
**FOREST_COMPONENT_BOOT_TIMEOUT_MS** {=gf:config/FOREST_COMPONENT_BOOT_TIMEOUT_MS .gf:ConfigVar label} — `max wait for a component socket before giving up` {gf:purpose}, default `15000` {gf:defaultValue ^^xsd:integer}.
**FOREST_COMPONENT_RESTART_DELAY_MS** {=gf:config/FOREST_COMPONENT_RESTART_DELAY_MS .gf:ConfigVar label} — `delay before restarting a crashed component` {gf:purpose}, default `3000` {gf:defaultValue ^^xsd:integer}.
**FOREST_COMPONENT_CLEANUP_DELAY_MS** {=gf:config/FOREST_COMPONENT_CLEANUP_DELAY_MS .gf:ConfigVar label} — `grace period before unlinking a swapped-out socket` {gf:purpose}, default `5000` {gf:defaultValue ^^xsd:integer}.
**FOREST_COMPONENT_SIGKILL_MS** {=gf:config/FOREST_COMPONENT_SIGKILL_MS .gf:ConfigVar label} — `SIGKILL old component after this grace (0 = never)` {gf:purpose}, default `0` {gf:defaultValue ^^xsd:integer}.
**FOREST_SHUTDOWN_TIMEOUT_MS** {=gf:config/FOREST_SHUTDOWN_TIMEOUT_MS .gf:ConfigVar label} — `graceful shutdown drain timeout` {gf:purpose}, default `5000` {gf:defaultValue ^^xsd:integer}.
**FOREST_PROXY_TIMEOUT_MS** {=gf:config/FOREST_PROXY_TIMEOUT_MS .gf:ConfigVar label} — `upstream component timeout, 0 = off (long-lived SSE/tunnels need off)` {gf:purpose}, default `0` {gf:defaultValue ^^xsd:integer}.
**FOREST_NODE_BIN** {=gf:config/FOREST_NODE_BIN .gf:ConfigVar label} — `runtime binary used to spawn components` {gf:purpose}, default `process.execPath` {gf:defaultValue}.
**FOREST_BACKUP_INITIAL_DELAY_MS** {=gf:config/FOREST_BACKUP_INITIAL_DELAY_MS .gf:ConfigVar label} — `delay before first backup sync` {gf:purpose}, default `10000` {gf:defaultValue ^^xsd:integer}.
**FOREST_BACKUP_INTERVAL_MS** {=gf:config/FOREST_BACKUP_INTERVAL_MS .gf:ConfigVar label} — `backup sync interval in milliseconds` {gf:purpose}, default `300000` {gf:defaultValue ^^xsd:integer}.

### Limits

**FOREST_RATE_LIMIT_MAX** {=gf:config/FOREST_RATE_LIMIT_MAX .gf:ConfigVar label} — `max failed auth/token attempts per IP per window` {gf:purpose}, default `5` {gf:defaultValue ^^xsd:integer}.
**FOREST_RATE_LIMIT_WINDOW_MS** {=gf:config/FOREST_RATE_LIMIT_WINDOW_MS .gf:ConfigVar label} — `rate limit window in milliseconds` {gf:purpose}, default `60000` {gf:defaultValue ^^xsd:integer}.
**FOREST_RATE_LIMIT_CLEANUP_MS** {=gf:config/FOREST_RATE_LIMIT_CLEANUP_MS .gf:ConfigVar label} — `stale rate-limit bucket sweep interval` {gf:purpose}, default `60000` {gf:defaultValue ^^xsd:integer}.
**FOREST_PROXY_MAX_SOCKETS** {=gf:config/FOREST_PROXY_MAX_SOCKETS .gf:ConfigVar label} — `max concurrent proxy connections to components` {gf:purpose}, default `128` {gf:defaultValue ^^xsd:integer}.

### Config Catalog Shape {=gf:ConfigCatalogShape .sh:NodeShape label}

> Every declared Config Variable must carry both its purpose and its default — a knob without a documented default is a trap, not a feature. {comment}

Every [Config Variable] {+gf:ConfigVar ?sh:targetClass} must have a **purpose** {+#cfgP ?sh:property sh:name label} and a **default value** {+#cfgD ?sh:property sh:name label}.

**Purpose Rule** {=#cfgP .sh:PropertyShape label} requires at least [1] {sh:minCount ^^xsd:integer} [string] {+xsd:string ?sh:datatype} value on the [purpose] {+gf:purpose ?sh:path} — why this knob exists. If purpose is absent, we say *Config Variable must have a purpose* {sh:message}.

**Default Rule** {=#cfgD .sh:PropertyShape label} requires at least [1] {sh:minCount ^^xsd:integer} value on the [defaultValue] {+gf:defaultValue ?sh:path} — what the forest assumes when the environment says nothing. If default is absent, we say *Config Variable must have a default value* {sh:message}.

---

## The Forest Is Self-Describing {=gf:stmt-self-describing .rdf:Statement .prov:Entity label}

**The entire forest** {+gf: ?rdf:subject} *is documented by* {+gf:documentedBy ?rdf:predicate} **its own MD-LD files** {+gf:ontologyFiles ?rdf:object}.

Reading this file reveals the complete kernel: what roles it plays, what they expect, what they produce, and how they work. Reading each component's `index.md` reveals that component's agent, entities, and roles. The ontology is the documentation. No separate manual required.

Generated by: [Kernel Boot] {+gf:kernel ?prov:wasGeneratedBy}
Established: [2026-10-18T00:00:00Z] {prov:generatedAtTime ^^xsd:dateTime}

---

## The Kernel's Philosophy

The kernel is not a framework. It is a **substrate** — a minimal runtime that enables self-describing, sovereign knowledge ecosystems. It provides the membrane, the memory, the identity, and the lifecycle. Everything else belongs to the author.

Every forest is unique. Every forest is owned. Every forest is understandable.

Plant a seed. Watch the forest grow.

🌲