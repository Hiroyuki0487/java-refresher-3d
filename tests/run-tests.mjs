// Node tests for profiles / messages / rephrase (client + Worker) / touch math.
// Run: node tests/run-tests.mjs
import assert from 'node:assert/strict';
import {
  PROFILES_KEY, LEGACY_SAVE_KEY, profileSaveKey, defaultState, sanitizeName,
  loadProfilesIndex, getActiveProfile, hasLegacySave, createProfile,
  renameProfile, setActiveProfile, deleteProfile, loadProfileState,
  saveProfileState, serializeProfileExport, parseProfileImport, importProfile,
} from '../profiles.js';
import { escapeHtml, greeting, weakSpotNudge, correctPraise, rankUp, bossTaunt } from '../messages.js';
import { isRephraseable, buildRephrasePayload, validateRephrased, fetchRephrased } from '../rephrase.js';
import {
  sanitizeIncomingQuestion, extractJson, validateModelOutput,
  onRequest, onRequestPost,
} from '../functions/api/rephrase.js';
import { joystickVector, clampJoystickOffset, pinchTargetDistance } from '../touch.js';
import { planRoute, groundAt } from '../pathfind.js';
import { ISLAND_LAYOUT, computeBridges } from '../world.js';

let passed = 0;
function check(name, fn) {
  return Promise.resolve()
    .then(fn)
    .then(() => { passed += 1; console.log(`ok - ${name}`); })
    .catch(err => { console.error(`FAIL - ${name}`); throw err; });
}

function fakeStorage(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k),
    _map: map,
  };
}

const mcq = {
  id: 'd0_c0', kind: 'mcq', xp: 120, title: 'The Boxed Integer Trap',
  prompt: 'What does this Java code print to stdout?',
  code: 'Integer a = 127;\nInteger b = 127;\nSystem.out.println(a == b);',
  options: ['true', 'false', 'null', 'It does not compile'],
  answer: 0,
  explanation: 'Integer cache…',
};
const fill = {
  id: 'd0_c2', kind: 'fill', prompt: 'Complete the switch branch so it returns 42.',
  code: 'case "SILVER" -> {\n    ___ 42;\n}', accepted: ['yield'], hint: 'Java 14 keyword',
  explanation: 'yield…',
};
const bug = {
  id: 'd0_c3', kind: 'bug', prompt: 'Click the buggy line.',
  code: 'try {\n} finally {\n    return 8080;\n}', bugLine: 2, explanation: 'finally return…',
};

// ---------------- profiles ----------------
await check('sanitizeName trims, collapses, caps, rejects empty', () => {
  assert.equal(sanitizeName('  Hiro  '), 'Hiro');
  assert.equal(sanitizeName('Hiro   the   Great'), 'Hiro the Great');
  assert.equal(sanitizeName(''), '');
  assert.equal(sanitizeName('   '), '');
  assert.equal(sanitizeName(null), '');
  assert.equal(sanitizeName('x'.repeat(40)).length, 24);
  assert.equal(sanitizeName('<script>alert(1)</script>').includes('<'), true); // kept as text; escaping is render-side
});

await check('create first profile migrates legacy save and removes legacy key', () => {
  const legacy = { ...defaultState(), xp: 777, mastered: ['d0_c0'], reviewQueue: ['d0_c1'], track: 'pro' };
  const storage = fakeStorage({ [LEGACY_SAVE_KEY]: JSON.stringify(legacy) });
  assert.equal(hasLegacySave(storage), true);
  const result = createProfile(storage, 'Hiro');
  assert.equal(result.migrated, true);
  assert.equal(result.profile.name, 'Hiro');
  assert.equal(result.state.xp, 777);
  assert.deepEqual(result.state.mastered, ['d0_c0']);
  assert.equal(storage.getItem(LEGACY_SAVE_KEY), null);
  assert.equal(loadProfileState(storage, result.profile.id).xp, 777);
  assert.equal(getActiveProfile(loadProfilesIndex(storage)).name, 'Hiro');
});

await check('second profile starts fresh, legacy does not migrate twice', () => {
  const storage = fakeStorage({ [LEGACY_SAVE_KEY]: JSON.stringify({ ...defaultState(), xp: 500 }) });
  createProfile(storage, 'Hiro');
  const second = createProfile(storage, 'Guest');
  assert.equal(second.migrated, false);
  assert.equal(second.state.xp, 0);
  assert.equal(loadProfilesIndex(storage).profiles.length, 2);
});

await check('empty name creates nothing', () => {
  const storage = fakeStorage();
  assert.equal(createProfile(storage, '   '), null);
  assert.equal(loadProfilesIndex(storage).profiles.length, 0);
});

await check('switch / rename / delete keep saves separate', () => {
  const storage = fakeStorage();
  const a = createProfile(storage, 'Hiro');
  saveProfileState(storage, a.profile.id, { ...defaultState(), xp: 100 });
  const b = createProfile(storage, 'Nahemae');
  saveProfileState(storage, b.profile.id, { ...defaultState(), xp: 200 });

  const idx = setActiveProfile(storage, a.profile.id);
  assert.equal(getActiveProfile(idx).name, 'Hiro');
  assert.equal(loadProfileState(storage, a.profile.id).xp, 100);
  assert.equal(loadProfileState(storage, b.profile.id).xp, 200);

  renameProfile(storage, a.profile.id, 'Hiro87');
  assert.equal(getActiveProfile(loadProfilesIndex(storage)).name, 'Hiro87');
  assert.equal(loadProfileState(storage, a.profile.id).xp, 100); // progress untouched

  const afterDelete = deleteProfile(storage, a.profile.id); // delete active
  assert.equal(afterDelete.profiles.length, 1);
  assert.equal(getActiveProfile(afterDelete).name, 'Nahemae');
  assert.equal(storage.getItem(profileSaveKey(a.profile.id)), null);
  assert.equal(loadProfileState(storage, b.profile.id).xp, 200);
});

await check('corrupt storage falls back to empty index / default state', () => {
  const storage = fakeStorage({ [PROFILES_KEY]: '{not json' });
  assert.deepEqual(loadProfilesIndex(storage).profiles, []);
  assert.equal(loadProfileState(storage, 'nope').xp, 0);
});

await check('export/import round-trip creates new profile, dedupes name', () => {
  const storage = fakeStorage();
  const a = createProfile(storage, 'Hiro');
  const state = { ...defaultState(), xp: 1234, mastered: ['d1_c2'] };
  saveProfileState(storage, a.profile.id, state);
  const text = serializeProfileExport(a.profile, state);
  assert.equal(parseProfileImport(text).name, 'Hiro');
  assert.equal(parseProfileImport('{"app":"other"}'), null);
  assert.equal(parseProfileImport('garbage'), null);

  const imported = importProfile(storage, text);
  assert.equal(imported.profile.name, 'Hiro 2');
  assert.equal(imported.state.xp, 1234);
  assert.equal(loadProfilesIndex(storage).profiles.length, 2);
  assert.equal(importProfile(storage, 'garbage'), null);
});

// ---------------- messages / escaping ----------------
await check('escapeHtml neutralizes markup in names', () => {
  assert.equal(escapeHtml('<img src=x onerror="pwn">'), '&lt;img src=x onerror=&quot;pwn&quot;&gt;');
  assert.equal(escapeHtml("Hiro's <b>"), 'Hiro&#39;s &lt;b&gt;');
  const evil = '<script>alert(1)</script>';
  assert.equal(escapeHtml(greeting(evil, { isReturning: true })).includes('<script>'), false);
});

await check('personalized messages include the custom name', () => {
  assert.match(greeting('Hiro', { isReturning: true, xp: 10 }), /Hiro/);
  assert.match(greeting('Hiro', { isReturning: false, xp: 0 }), /Hiro/);
  assert.match(correctPraise('Hiro', 5), /Hiro/);
  assert.match(rankUp('Hiro', 'Senior Engineer'), /Hiro.*Senior Engineer|Senior Engineer.*Hiro/);
  assert.match(bossTaunt('Hiro', 'NPE Hydra'), /Hiro/);
  assert.match(weakSpotNudge('Hiro', { areaLabel: 'Collections & Streams', reviewCount: 2 }), /Collections & Streams/);
  assert.equal(weakSpotNudge('Hiro', {}), null);
});

// ---------------- client rephrase validation ----------------
await check('isRephraseable: mcq + fill yes, bug no', () => {
  assert.equal(isRephraseable(mcq), true);
  assert.equal(isRephraseable(fill), true);
  assert.equal(isRephraseable(bug), false);
  assert.equal(isRephraseable(null), false);
  assert.equal(isRephraseable({ kind: 'mcq', options: ['a'], answer: 0 }), false);
});

await check('payload never includes explanation/id/xp', () => {
  const payload = buildRephrasePayload(mcq);
  assert.deepEqual(Object.keys(payload).sort(), ['answer', 'code', 'kind', 'options', 'prompt']);
});

await check('validateRephrased accepts a good mcq rewrite, preserves original fields', () => {
  const candidate = {
    prompt: 'What lands on stdout when this runs?',
    code: 'Integer x = 127;\nInteger y = 127;\nSystem.out.println(x == y);',
    options: ['false', 'It does not compile', 'true', 'null'],
    answer: 2,
  };
  const merged = validateRephrased(mcq, candidate);
  assert.equal(merged.answer, 2);
  assert.equal(merged.options[merged.answer], 'true');
  assert.equal(merged.id, 'd0_c0');
  assert.equal(merged.xp, 120);
  assert.equal(merged.explanation, mcq.explanation);
});

await check('validateRephrased rejects bad mcq rewrites', () => {
  const base = {
    prompt: 'Reworded?', code: mcq.code,
    options: ['false', 'true', 'null', 'It does not compile'], answer: 1,
  };
  assert.ok(validateRephrased(mcq, base)); // sanity: base is good
  // correct answer changed
  assert.equal(validateRephrased(mcq, { ...base, options: ['false', 'TRUE!', 'null', 'x'], answer: 1 }), null);
  // answer index points at wrong option
  assert.equal(validateRephrased(mcq, { ...base, answer: 0 }), null);
  // wrong option count
  assert.equal(validateRephrased(mcq, { ...base, options: ['true', 'false'], answer: 0 }), null);
  // duplicate options
  assert.equal(validateRephrased(mcq, { ...base, options: ['true', 'true', 'null', 'x'], answer: 0 }), null);
  // echo of original (not a rephrase)
  assert.equal(validateRephrased(mcq, { prompt: mcq.prompt, code: mcq.code, options: [...mcq.options], answer: 0 }), null);
  // garbage shapes
  assert.equal(validateRephrased(mcq, null), null);
  assert.equal(validateRephrased(mcq, { prompt: 42 }), null);
  assert.equal(validateRephrased(mcq, { ...base, answer: 9 }), null);
});

await check('validateRephrased fill: prompt only, code/accepted untouched', () => {
  const merged = validateRephrased(fill, { prompt: 'Which keyword hands 42 back from this block?' });
  assert.equal(merged.prompt, 'Which keyword hands 42 back from this block?');
  assert.equal(merged.code, fill.code);
  assert.deepEqual(merged.accepted, ['yield']);
  assert.equal(validateRephrased(fill, { prompt: fill.prompt }), null); // echo
  assert.equal(validateRephrased(fill, {}), null);
});

await check('fetchRephrased: success, http error, throw, bad shape, timeout all handled', async () => {
  const good = {
    ok: true,
    json: async () => ({ question: { prompt: 'Reworded?', code: mcq.code, options: ['false', 'true', 'null', 'It does not compile'], answer: 1 } }),
  };
  assert.ok(await fetchRephrased(mcq, { fetchImpl: async () => good }));
  assert.equal(await fetchRephrased(mcq, { fetchImpl: async () => ({ ok: false, status: 404 }) }), null);
  assert.equal(await fetchRephrased(mcq, { fetchImpl: async () => { throw new Error('offline'); } }), null);
  assert.equal(await fetchRephrased(mcq, { fetchImpl: async () => ({ ok: true, json: async () => ({ nope: 1 }) }) }), null);
  assert.equal(await fetchRephrased(bug, { fetchImpl: async () => good }), null); // never even asks
  const hanging = (url, opts) => new Promise((_, reject) => {
    opts.signal.addEventListener('abort', () => reject(new Error('aborted')));
  });
  assert.equal(await fetchRephrased(mcq, { fetchImpl: hanging, timeoutMs: 30 }), null);
});

// ---------------- Worker function ----------------
await check('worker sanitizeIncomingQuestion whitelists and rejects bug', () => {
  assert.ok(sanitizeIncomingQuestion({ ...mcq, explanation: 'leak' }));
  assert.equal(sanitizeIncomingQuestion(mcq).explanation, undefined);
  assert.equal(sanitizeIncomingQuestion(bug), null);
  assert.equal(sanitizeIncomingQuestion({ kind: 'mcq', prompt: 'x', code: '', options: ['a'], answer: 0 }), null);
  assert.equal(sanitizeIncomingQuestion(null), null);
});

await check('worker extractJson tolerates fences/chatter', () => {
  assert.deepEqual(extractJson('```json\n{"a":1}\n```'), { a: 1 });
  assert.deepEqual(extractJson('Sure! {"a":2} hope that helps'), { a: 2 });
  assert.equal(extractJson('no json here'), null);
});

await check('worker validateModelOutput anchors correct answer, falls back to shuffled originals', () => {
  const good = {
    prompt: 'Reworded?', code: 'Integer x = 127;\nInteger y = 127;\nSystem.out.println(x == y);',
    options: ['false', 'null', 'true', 'It does not compile'],
    correctAnswerText: 'true',
  };
  const out = validateModelOutput(mcq, good);
  assert.equal(out.answer, 2);
  // Model options missing the correct answer -> original options shuffled, answer still true
  const fb = validateModelOutput(mcq, { ...good, options: ['false', 'null', 'yes', 'x'] });
  assert.equal(fb.options[fb.answer], 'true');
  assert.deepEqual([...fb.options].sort(), [...mcq.options].sort());
  // Prompt-only output (simple retry) also works
  const po = validateModelOutput(mcq, { prompt: 'Totally reworded prompt?' });
  assert.equal(po.options[po.answer], 'true');
  assert.equal(po.code, mcq.code);
  assert.equal(validateModelOutput(fill, { prompt: 'Reworded fill prompt?' }).prompt, 'Reworded fill prompt?');
});

function mockRequest(body, { method = 'POST', origin = 'https://java3d.example.com', url = 'https://java3d.example.com/api/rephrase' } = {}) {
  return new Request(url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(origin ? { Origin: origin } : {}) },
    body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
  });
}

await check('worker POST happy path with mocked Workers AI', async () => {
  const env = {
    AI: {
      run: async (model, opts) => {
        assert.match(model, /llama/);
        assert.ok(Array.isArray(opts.messages));
        return { response: JSON.stringify({
          prompt: 'What lands on stdout?',
          code: 'Integer x = 127;\nInteger y = 127;\nSystem.out.println(x == y);',
          options: ['false', 'true', 'null', 'It does not compile'],
          correctAnswerText: 'true',
        }) };
      },
    },
  };
  const res = await onRequestPost({ request: mockRequest(buildRephrasePayload(mcq)), env });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.question.options[data.question.answer], 'true');
});

await check('worker guards: method, origin, bad json, bug kind, missing AI, quota throw, bad model output', async () => {
  const env = { AI: { run: async () => ({ response: '{"prompt":"x"}' }) } };
  assert.equal((await onRequest({ request: mockRequest(null, { method: 'GET' }), env })).status, 405);
  assert.equal((await onRequestPost({ request: mockRequest(buildRephrasePayload(mcq), { origin: 'https://evil.example' }), env })).status, 403);
  assert.equal((await onRequestPost({ request: mockRequest('{oops'), env })).status, 400);
  assert.equal((await onRequestPost({ request: mockRequest(bug), env })).status, 422);
  assert.equal((await onRequestPost({ request: mockRequest(buildRephrasePayload(mcq)), env: {} })).status, 503);
  const quotaEnv = { AI: { run: async () => { throw new Error('quota'); } } };
  assert.equal((await onRequestPost({ request: mockRequest(buildRephrasePayload(mcq)), env: quotaEnv })).status, 503);
  const echoEnv = { AI: { run: async () => ({ response: JSON.stringify({ prompt: mcq.prompt, code: mcq.code, options: mcq.options }) }) } };
  assert.equal((await onRequestPost({ request: mockRequest(buildRephrasePayload(mcq)), env: echoEnv })).status, 422); // echo, not a rephrase
  const big = mockRequest('x'.repeat(20 * 1024));
  assert.equal((await onRequestPost({ request: big, env })).status, 413);
});

await check('joystickVector dead zone, analog magnitude, clamp', () => {
  assert.deepEqual(joystickVector(2, -2, 50), { x: 0, y: 0, magnitude: 0, active: false });
  const half = joystickVector(0, -25, 50); // half deflection up = forward
  assert.equal(half.active, true);
  assert.ok(half.y < -0.4 && half.y > -0.5, `half y ${half.y}`);
  assert.equal(half.x, 0);
  const full = joystickVector(100, 0, 50); // past the rim clamps to full
  assert.equal(full.magnitude, 1);
  assert.equal(full.x, 1);
  const diag = joystickVector(50, 50, 50);
  assert.ok(Math.abs(Math.hypot(diag.x, diag.y) - 1) < 1e-9);
  assert.deepEqual(clampJoystickOffset(100, 0, 50), { x: 50, y: 0 });
  assert.deepEqual(clampJoystickOffset(10, -10, 50), { x: 10, y: -10 });
});

await check('pinchTargetDistance zooms in/out and clamps', () => {
  assert.equal(pinchTargetDistance(20, 100, 200), 10); // spread = zoom in
  assert.equal(pinchTargetDistance(20, 200, 100), 34); // pinch = zoom out, clamped
  assert.equal(pinchTargetDistance(20, 0, 100), 20);   // degenerate input is safe
});


// ---------------- tap-to-move routing ----------------
const BRIDGES = computeBridges();
function assertRouteWalkable(start, route) {
  assert.ok(route, 'route exists');
  let from = start;
  for (const w of route.waypoints) {
    const segLen = Math.hypot(w.x - from.x, w.z - from.z);
    const steps = Math.max(1, Math.ceil(segLen / 0.3));
    for (let s = 0; s <= steps; s++) {
      const x = from.x + (w.x - from.x) * (s / steps);
      const z = from.z + (w.z - from.z) * (s / steps);
      assert.ok(groundAt(x, z, ISLAND_LAYOUT, BRIDGES), `ground at ${x.toFixed(1)},${z.toFixed(1)}`);
    }
    from = w;
  }
}

await check('tap-to-move: same island goes direct, destination clamped inside rim', () => {
  const start = { x: 0, z: 5 };
  const route = planRoute(start, { x: 6, z: -4 }, ISLAND_LAYOUT, BRIDGES);
  assertRouteWalkable(start, route);
  assert.equal(route.waypoints.length, 1);
  const rim = planRoute(start, { x: 14.4, z: 0 }, ISLAND_LAYOUT, BRIDGES);
  assert.ok(Math.hypot(rim.destination.x, rim.destination.z) <= 14.5 - 0.8);
});

await check('tap-to-move: cross one bridge and multiple islands in chain order', () => {
  const start = { x: 0, z: 5 };
  const one = planRoute(start, { x: 32, z: -16 }, ISLAND_LAYOUT, BRIDGES);
  assertRouteWalkable(start, one);
  assert.ok(one.waypoints.length >= 4);
  const all = planRoute(start, { x: 126, z: -2 }, ISLAND_LAYOUT, BRIDGES);
  assertRouteWalkable(start, all);
  const back = planRoute({ x: 126, z: 3 }, { x: 0, z: 0 }, ISLAND_LAYOUT, BRIDGES);
  assertRouteWalkable({ x: 126, z: 3 }, back);
  // x generally increases island to island (no ocean shortcut)
  const xs = all.waypoints.map(w => w.x);
  assert.ok(xs[xs.length - 1] > 120);
});

await check('tap-to-move: tapping a bridge stops on that bridge', () => {
  const b = BRIDGES[1];
  const mid = { x: (b.start[0] + b.end[0]) / 2, z: (b.start[2] + b.end[2]) / 2 };
  const start = { x: 0, z: 5 };
  const route = planRoute(start, mid, ISLAND_LAYOUT, BRIDGES);
  assertRouteWalkable(start, route);
  const g = groundAt(route.destination.x, route.destination.z, ISLAND_LAYOUT, BRIDGES);
  assert.equal(g.kind, 'bridge');
  assert.equal(g.bridgeIndex, 1);
  // Already on that bridge: walk along it, even from its edge.
  const edgeStart = { x: mid.x, z: mid.z + 2.0 };
  const along = planRoute(edgeStart, { x: b.end[0], z: b.end[2] }, ISLAND_LAYOUT, BRIDGES);
  assertRouteWalkable(edgeStart, along);
});

await check('tap-to-move: rim start routes inward first, ocean tap rejected', () => {
  const rimStart = { x: -14.2, z: 0 };
  const route = planRoute(rimStart, { x: 64, z: 2 }, ISLAND_LAYOUT, BRIDGES);
  assertRouteWalkable(rimStart, route);
  assert.ok(Math.hypot(route.waypoints[0].x, route.waypoints[0].z) < 13.5, 'first step inward');
  assert.equal(planRoute({ x: 0, z: 5 }, { x: 16, z: 22 }, ISLAND_LAYOUT, BRIDGES), null);
  assert.equal(planRoute({ x: 0, z: 5 }, { x: 63, z: -60 }, ISLAND_LAYOUT, BRIDGES), null);
  assert.equal(planRoute({ x: 16, z: 22 }, { x: 0, z: 0 }, ISLAND_LAYOUT, BRIDGES), null);
});

await check('pinch zoom reaches overview range when max raised', () => {
  assert.equal(pinchTargetDistance(34, 200, 50, 9.5, 210), 136);
  assert.equal(pinchTargetDistance(200, 200, 50, 9.5, 210), 210);
});

console.log(`\nAll ${passed} checks passed.`);
