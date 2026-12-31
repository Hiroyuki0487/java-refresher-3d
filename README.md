# JVM Odyssey — 3D Java Refresher Game

A zero-dependency, offline-ready **3D WebGL game** designed to help rusty Java developers shake off the cobwebs and get back to professional (Java 17/21+) speed.

## Features

- **Adaptive Skill Check & Custom Study Plan (`P`)**: Take a quick 9-question placement quiz (with *"Not sure yet"* skip buttons!) to see your strengths & weak spots across 6 pillars (*Core Basics*, *OOP*, *Collections*, *REST & Spring*, *SQL & Auth*, *Concurrency & JVM*). Choose **⚡ Fast-Track** (laser-focused weak-spot essentials) or **🌿 Steady Guided Pace** (step-by-step with Quick Lessons & auto-hints) — priority crystals light up **gold (`★ PLAN FOCUS`)** right inside the 3D world!
- **3 Tracks (135 Challenges Total)** — switch anytime from the title screen or top-right HUD:
  - **🌱 New / Returning (Beginner — Default)**: Friendly fundamentals (`int`, `println`, `if/else`, loops, arrays, classes, `ArrayList`, `HashMap`, `try/catch`, lambdas, records) with a **📖 Quick Lesson** mini-card inside every challenge!
  - **🌐 Full-Stack Java**: REST & HTTP, Spring Boot (`@RestController`, DI, validation, `@RestControllerAdvice`), SQL & JPA (joins, SQLi prevention, N+1, `@Transactional`), Frontend/React API bridge (`fetch()`, CORS, `async/await`, `key`), Auth (`BCrypt`, `401`/`403`, JWT), JUnit 5, Docker & CI/CD — also with **📖 Quick Lesson** mini-cards!
  - **🔥 Pro Refresher**: Interview- and production-grade Java 8 → 21 (`Integer` cache, `HashMap` treeification, `sealed` classes, virtual thread pinning, Generational ZGC).
- **Custom 3D WebGL Archipelago ("JVM Odyssey")**: Explore 5 floating 3D islands suspended above a glowing memory sea, connected by light bridges.
- **4 Challenge Formats**: Output Prediction, Spot-the-Bug Code Review (click the buggy line!), Fill-in-the-Blank Syntax, and Senior Architecture / Modern Java 21 choices.
- **Multi-Stage District Bosses**: Defeat the corrupted Production Core on each island.
- **Spaced-Repetition Weak-Spot Queue**: Missed questions automatically become red review nodes and stay queued until you nail them.
- **Java 8 → 21 Quick Ref Drawer**: Built-in cheat sheet accessible anytime (`C` key or HUD button).
- **Mobile Touch Controls** (v1.0): On phones/tablets an analog left-thumb joystick, Jump/Dash/Open buttons clear of the Android nav keys, drag-to-orbit, pinch-to-zoom, and tap-a-crystal picking — all multi-touch at once. Title/HUD/modals reflow for portrait and landscape (landscape plays best); desktop keyboard/mouse is unchanged.
- **Procedural Web Audio SFX** (muteable) and **automatic `localStorage` saves**.
- **Player Profiles with Custom Names**: Pick any handle (e.g. "Hiro") on the title screen — greetings, praise, rank-ups and boss taunts address you by it. Each profile keeps its own progress/track/plan/review queue; switch, rename, delete, or export/import a save as JSON from the title screen. A pre-profiles save migrates into the first profile created.
- **AI-Reworded Review Questions** (hosted copy): When a missed question returns via the review queue, a Cloudflare Workers AI function (`functions/api/rephrase.js`) rewrites it — same concept, same correct answer, fresh wording and shuffled options — so review can't be passed by recognition. MCQ gets a full rewrite, fill-in-the-blank gets its prompt reworded only, spot-the-bug is never touched (its answer is a line number). Any failure (offline, local server, free daily AI quota spent) silently falls back to the original question. See `DEPLOY.md`.

## Controls

| Action | Input |
| --- | --- |
| Move | `W` `A` `S` `D` or Arrow keys, or click/tap walkable ground (island or bridge) and DukeBot walks there — routes across bridges, never off an edge; manual input cancels |
| Jump | `Space` |
| Dash | `Shift` |
| Rotate Camera | Right-drag / Left-drag or `Q` / `E` |
| Zoom | Mouse wheel / pinch — zoom far out for a whole-world overview (view only; zoom back in to move) |
| Open Monolith / Portal | Walk close & press `F` / `Enter`, **or click directly on any 3D node** |
| District Map / Fast Travel | `M` |
| Move (touch) | Left-thumb virtual joystick (analog — gentle push walks) |
| Jump / Dash / Open (touch) | On-screen buttons, bottom-right |
| Orbit / Zoom / Open (touch) | Drag / pinch / tap any 3D node; tap ground to walk there |
| Java Quick Ref Cheat Sheet | `C` |

## Run Locally

No Node.js, npm, or Java JDK required — just Python (or any static file server):

```bash
python3 -m http.server 8765
```

Then open `http://localhost:8765` in any modern browser.
