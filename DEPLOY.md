# Deploying JVM Odyssey to Cloudflare (java3d.bradysledger.com)

Private/unlisted, free tier. The game is static files (the 3D runs on the
player's GPU, so hosting costs nothing per player) plus one small
serverless function for AI question rephrasing.

**What gets deployed**

- Static game: `index.html`, `styles.css`, the `*.js` modules.
- `functions/api/rephrase.js` — a Cloudflare Pages Function at
  `POST /api/rephrase` that calls Workers AI (binding name `AI`) to
  reword missed review questions. No API key exists anywhere; the
  binding is the credential, and it never reaches the browser.

## Option A — Wrangler CLI (recommended; gets you the AI function)

Run these in Konsole from inside the `java-refresher-3d` folder.
(Fish-safe as written; `npx` fetches Wrangler on first use.)

```
cd ~/Documents/"Application Projects"/DevProjects/Antigravity/java-refresher-3d
npx wrangler login
npx wrangler pages deploy . --project-name java3d
```

1. `wrangler login` opens a browser tab to authorize — approve it
   (account: the same Cloudflare account that holds bradysledger.com).
2. First deploy asks to create the `java3d` Pages project — say yes,
   production branch can be anything (e.g. `main`).
3. Wrangler reads `wrangler.toml`, which already declares the Workers AI
   binding (`AI`). If a deploy ever complains the binding is missing,
   add it in the dashboard: Pages project `java3d` → Settings →
   Functions → AI bindings → variable name `AI` → save → redeploy.
4. You get a `*.pages.dev` URL. That URL works immediately but keep it
   unlisted — the custom domain below is the one to bookmark.

Updating later is the same one command: `npx wrangler pages deploy . --project-name java3d`.
Tell Antigravity/other tools the files changed externally before they edit.

## Option B — Dashboard drag-and-drop (static only, no AI)

Cloudflare dashboard → Workers & Pages → Create → Pages → Upload assets →
drag the folder in. **Caveat:** drag-and-drop deploys static files only;
the `functions/` AI endpoint is not picked up this way. The game still
plays perfectly — review questions just show their original wording
(the rephrase call fails quietly by design). Use Option A if you want
the AI rewording.

## Attach the custom domain java3d.bradysledger.com

1. Dashboard → Workers & Pages → `java3d` → Custom domains → Set up a
   custom domain.
2. Enter `java3d.bradysledger.com`. Since bradysledger.com's DNS is
   already on this Cloudflare account, it creates the DNS record for
   you — confirm/activate.
3. Wait a minute or two for the certificate, then open
   `https://java3d.bradysledger.com`.
4. Don't link it from the main site or anywhere public — unlisted,
   same as the other games.

## Automatic updates like Greed (planned, agreed 2026-12-30)

Current `java3d` Pages project is Direct Upload (Wrangler), so updates are
manual and it cannot be connected to Git later. Greed-style auto-deploy plan:

1. Create/push a GitHub repo for java-refresher-3d (Muse pushes, Stephen
   approves the tap). Include `version.js` (title-screen version tag,
   currently v1.0; bump every release) and the mobile touch controls
   (`touch.js` + responsive CSS) built 2026-12-30 — v1.0 is the first
   auto-deployed release, mobile included.
2. Create a NEW Git-connected Pages project from that repo: production
   branch `main`, no build command, build output directory `/` (root).
   `functions/` and the Workers AI binding in `wrangler.toml` come along.
3. Verify the new project's `*.pages.dev` address loads and
   `/api/rephrase` works.
4. Move the `java3d.bradysledger.com` custom domain from the old
   direct-upload project to the new Git-connected project.
5. Delete the old direct-upload `java3d` project only after the domain
   serves from the new project.
6. From then on: Muse builds + bumps `version.js`, Stephen taps to
   approve the GitHub push, Cloudflare deploys automatically.

Prepped 2026-12-30 night to shorten tomorrow: custom domain already
serving the pre-mobile build; Muse's GitHub connection is the
`Hiroyuki0487` account (the only one linked) and no java-refresher-3d
repo exists yet, so repo will be `Hiroyuki0487/java-refresher-3d`,
**public** (Stephen's call 2026-12-30: Cloudflare has fewer issues with
public repos, and he's virtually unknown anyway; the game address itself
still isn't linked anywhere public).
Secret scan clean (only fake teaching examples in question content);
`.gitignore` added. New Pages project name cannot be `java3d` while the
old direct-upload project exists — either create the Git project under a
temp name, verify, move domain, delete old; or
delete old first and reuse `java3d` (brief downtime, zip is the fallback).
If the project name differs from `java3d`, update `name` in
`wrangler.toml` to match before the first push. Exact Cloudflare values:
production branch `main`, framework preset None, build command empty,
build output directory `/`.

## Free-tier notes (why this can't surprise-bill you)

- **Pages static hosting:** unlimited bandwidth and requests on the free
  plan. 500 builds/month (a deploy = a build; you'll use a handful).
- **Pages Functions:** 100,000 requests/day free, shared across the
  account. Each rephrase is one request.
- **Workers AI:** 10,000 Neurons/day free (resets 00:00 UTC). A question
  rephrase on the small Llama 3.1 8B model is a few hundred tokens, so
  the free pool covers on the order of hundreds of rephrases a day.
  On the Workers **Free** plan there is no overage billing: once the
  daily pool is spent, AI calls error out, `/api/rephrase` returns 503,
  and the game silently shows the original question. Worst case is
  "no rewording today," never a charge.
- One honest caveat: anyone who has the URL could call `/api/rephrase`
  directly and burn the day's free AI pool (the endpoint checks
  same-origin, POST-only, and body size, but has no login). Impact is
  capped at losing rewording until midnight UTC. Keeping the address
  unlisted is the practical guard.

## Test /api/rephrase after deploying

In Konsole (fish-safe):

```
curl -s -X POST https://java3d.bradysledger.com/api/rephrase -H "Content-Type: application/json" -d '{"kind":"mcq","prompt":"What does this print?","code":"Integer a = 127;\nInteger b = 127;\nSystem.out.println(a == b);","options":["true","false"],"answer":0}'
```

Expect a JSON reply like `{"question":{"prompt":"...","code":"...","options":[...],"answer":0}}`
with reworded prompt/code, shuffled options, and the correct option text
(`true`) unchanged. A `503` means the AI binding isn't set up yet (see
step 3 above) or the day's free pool is spent; a `422` means the model's
rewrite failed validation and was rejected — both are safe, the game
falls back to the original question.

In-game check: miss a question on purpose, then hit the ⟳ Review button
in the HUD. The question should swap to reworded text within a couple of
seconds with a small purple `↻ rephrased` tag. (Fill-in-the-blank gets
its prompt reworded only; spot-the-bug is never reworded, on purpose —
its answer is a line number.)

## Saves don't sync between addresses

Progress lives in each browser's localStorage, per address:
`localhost:8000`, the `*.pages.dev` URL, and `java3d.bradysledger.com`
each have separate saves. To carry progress across, use **⬇ Export Save**
on the title screen in one copy and **⬆ Import Save** in the other
(import creates a new profile; it never overwrites).

## Running locally (unchanged)

```
cd ~/Documents/"Application Projects"/DevProjects/Antigravity/java-refresher-3d
python3 -m http.server 8000
```

Then `http://localhost:8000`. There's no `/api` locally, so rephrase
requests 404 and review questions show their original wording — by
design. Pick one port and stick with it so your save stays put.

## Mobile check after the first auto-deploy

Open `https://java3d.bradysledger.com` on the phone (landscape plays best):
title screen shows **v1.0** bottom-right; in game, the joystick (bottom-left)
and Jump/Dash buttons (bottom-right) sit clear above the nav keys; drag
orbits, pinch zooms, tapping a crystal opens it, and joystick + jump work
at the same time. Profiles/saves are per browser + per address, so the
phone keeps its own profile unless you export/import.

Address decided 2026-12-30: **jvody.bradysledger.com** (JV+Ody, 5 chars
like games.bradysledger.com). Attach jvody to the new Git-connected
project as the primary address (try Pages project name `jvody`, fallback
`jvody-game` if that pages.dev name is taken; set `name` in wrangler.toml
to match the project before first push). java3d.bradysledger.com stays on
the old direct-upload project until it is deleted, then may be attached
as a secondary address. Saves are per-address: make the main profile at
jvody. Content focus (checked 2026-12-30): Java 17+21 main, 8/11 legacy
awareness, 25 emerging LTS; 16 is dead non-LTS.
