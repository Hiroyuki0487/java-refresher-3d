# JVM Odyssey — deploy setup (live since 2026-12-30)

**Play:** https://jvody.bradysledger.com (unlisted — don't link it publicly)
**Repo:** https://github.com/Hiroyuki0487/java-refresher-3d (public, Stephen's call:
Cloudflare has fewer issues with public repos; revisit visibility/license
before ever selling the game)
**Hosting:** Cloudflare Pages project `jvody` (also https://jvody.pages.dev),
Git-connected to the repo. The old direct-upload `java3d` project and the
`java3d.bradysledger.com` domain were deleted 2026-12-30 after jvody verified.

## How updates work (Greed-style, automatic)

1. Muse builds + tests (`node tests/run-tests.mjs`, currently 22 checks).
2. Bump `JVM_ODYSSEY_VERSION` in `version.js` every shipped release
   (patch fix = 1.0.1, feature = 1.1, docs-only = 1.0.1d style suffix).
   The title screen shows it bottom-right.
3. Stephen taps to approve the GitHub push to `main`.
4. Cloudflare sees the push and deploys automatically
   (production branch `main`, framework preset None, no build command,
   build output directory `/`).
5. Verify: `curl -s https://jvody.bradysledger.com/version.js` shows the
   new version, then load the game.

No Wrangler/manual upload needed anymore. Cloudflare's GitHub app is
installed on the personal **Hiroyuki0487** account with access limited to
only this repo (the old Hiro0487 org installation is leftover; Greed was
verified still loading after the change).

## AI question rephrasing

`functions/api/rephrase.js` — Pages Function at `POST /api/rephrase`,
Workers AI binding named `AI` (declared in `wrangler.toml`; no API key
exists anywhere). It rewords missed review questions so they can't be
passed by recognition. Since v1.0.1 it is deliberately forgiving:
full rewrite first, prompt-only retry second, and if the model's options
don't validate, the server shuffles the original options itself — the
correct answer text can never drift. Any failure (quota, validation,
offline) silently falls back to the original question.

Free-tier safety: Pages static hosting is unlimited; Functions get
100k requests/day; Workers AI gets 10,000 Neurons/day (resets 00:00 UTC).
On the Workers Free plan there is no overage billing — worst case is
"no rewording until midnight UTC," never a charge. Keeping the address
unlisted is the practical guard against strangers burning the AI pool.

Test it (fish-safe):

```
curl -s -X POST https://jvody.bradysledger.com/api/rephrase -H "Content-Type: application/json" -H "Origin: https://jvody.bradysledger.com" -d '{"kind":"mcq","prompt":"Which keyword prevents a class from being subclassed in Java?","code":"","options":["final","static","abstract","volatile"],"answer":0}'
```

Expect `200` with a reworded prompt and shuffled options, correct option
(`final`) unchanged. `503` = AI binding/quota; `422` = rewrite rejected;
both are safe fallbacks in-game. Fill-in-the-blank gets prompt-only
rewording; spot-the-bug is never reworded (its answer is a line number).

## Saves are per browser + per address

Profiles/progress live in localStorage. `jvody.bradysledger.com`,
`jvody.pages.dev`, and `localhost:8000` each have separate saves.
Use Export Save / Import Save on the title screen to move progress
(import creates a new profile, never overwrites). Main profile lives
at jvody.

## Running locally

```
cd ~/Documents/"Application Projects"/DevProjects/Antigravity/java-refresher-3d
python3 -m http.server 8000
```

Then `http://localhost:8000`. No `/api` locally, so review questions
show original wording — by design.

## Notes / parked ideas

- Mobile: analog joystick + Jump/Dash/Open clear above nav keys, pinch
  zoom (far out = whole-world overview, view only), tap crystal,
  tap ground to walk there (v1.1, routes across bridges), landscape
  plays best. Stephen's A16 finger test pending as of 2026-12-30.
- Content focus (checked 2026-12-30): Java 17+21 main event, 8/11 legacy
  awareness, 25 emerging LTS, 16 dead non-LTS. Possible v1.1 rebalance.
- Repo layout: Stephen would prefer his Application-Projects/DevProjects
  structure eventually; standalone repo for now, deal with it later.
- If the game ever gets sold: revisit public repo + license first.
