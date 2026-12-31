// Main game controller for JVM Odyssey — 3D Java Refresher Game
import { Engine3D } from './engine3d.js';
import { buildWorld, ISLAND_LAYOUT } from './world.js';
import { DISTRICTS as PRO_DISTRICTS, CHEAT_SHEET as PRO_CHEAT_SHEET, RANKS } from './questions.js';
import { BEGINNER_DISTRICTS, BEGINNER_CHEAT_SHEET } from './beginner_questions.js';
import { FULLSTACK_DISTRICTS, FULLSTACK_CHEAT_SHEET } from './fullstack_questions.js';
import { SKILL_AREAS, DIAGNOSTIC_QUESTIONS, evaluateDiagnostic, buildPersonalizedPlan } from './diagnostic.js';
import { SoundFX } from './audio.js';
import {
  defaultState, loadProfilesIndex, getActiveProfile, hasLegacySave,
  createProfile, renameProfile, setActiveProfile, deleteProfile,
  loadProfileState, saveProfileState, serializeProfileExport, importProfile,
} from './profiles.js';
import {
  escapeHtml, greeting, weakSpotNudge, correctPraise, incorrectEncouragement,
  rankUp, bossTaunt, bossStageClear, bossDefeated, victoryLine, startToast,
} from './messages.js';
import { isRephraseable, fetchRephrased } from './rephrase.js';
import { JVM_ODYSSEY_VERSION } from './version.js';
import { joystickVector, clampJoystickOffset, pinchTargetDistance } from './touch.js';
import { planRoute, projectOnBridge } from './pathfind.js';

// Camera zoom: normal play range is 9.5-34 (unchanged feel). Zooming
// past OVERVIEW_DIST keeps going out to CAM_MAX_DIST for a whole-world
// overview; there the camera focus blends to the world center and
// tap-to-move is view-only.
const CAM_MIN_DIST = 9.5;
const CAM_PLAY_MAX_DIST = 34;
const CAM_MAX_DIST = 210;
const OVERVIEW_DIST = 42;
const WORLD_CENTER = [63, 4, -6];

const TRACK_ORDER = ['beginner', 'fullstack', 'pro'];
const TRACK_META = {
  beginner: {
    districts: BEGINNER_DISTRICTS,
    cheatSheet: BEGINNER_CHEAT_SHEET,
    label: '🌱 Beginner',
    toast: 'Switched to 🌱 Beginner Basics Track!',
    cheatTitle: 'Java Basics Cheat Sheet',
  },
  fullstack: {
    districts: FULLSTACK_DISTRICTS,
    cheatSheet: FULLSTACK_CHEAT_SHEET,
    label: '🌐 Full-Stack',
    toast: 'Switched to 🌐 Full-Stack Java Track!',
    cheatTitle: 'Full-Stack Java Cheat Sheet',
  },
  pro: {
    districts: PRO_DISTRICTS,
    cheatSheet: PRO_CHEAT_SHEET,
    label: '🔥 Pro Track',
    toast: 'Switched to 🔥 Pro Refresher Track!',
    cheatTitle: 'Java 8 → 21 Cheat Sheet',
  },
};

// ---------------- Java Syntax Highlighter ----------------
const JAVA_KEYWORDS = new Set([
  'public','private','protected','class','interface','record','sealed','permits','non-sealed',
  'extends','implements','abstract','final','static','void','new','return','yield','if','else',
  'switch','case','default','when','for','while','try','catch','finally','throw','throws',
  'synchronized','volatile','instanceof','var','null','true','false','this','super','import','package',
  'int','long','double','float','boolean','byte','short','char'
]);

function formatProse(s) {
  return escapeHtml(s || '').replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
}

function highlightJavaLine(line, allowBlank = false) {
  // Handle single-line comment cleanly
  const cmtIdx = line.indexOf('//');
  let codePart = cmtIdx >= 0 ? line.slice(0, cmtIdx) : line;
  const cmtPart = cmtIdx >= 0 ? line.slice(cmtIdx) : '';

  const tokenRe = /("(?:\\.|[^"\\])*"|@[A-Za-z_][A-Za-z0-9_]*|___|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  let out = '';
  let last = 0;
  let m;
  while ((m = tokenRe.exec(codePart)) !== null) {
    out += escapeHtml(codePart.slice(last, m.index));
    const tok = m[0];
    if (allowBlank && tok === '___') {
      out += `<span class="code-blank-chip">???</span>`;
    } else if (tok.startsWith('"')) {
      out += `<span class="tok-str">${escapeHtml(tok)}</span>`;
    } else if (tok.startsWith('@')) {
      out += `<span class="tok-ann">${escapeHtml(tok)}</span>`;
    } else if (/^\d/.test(tok)) {
      out += `<span class="tok-num">${tok}</span>`;
    } else if (JAVA_KEYWORDS.has(tok)) {
      out += `<span class="tok-kw">${tok}</span>`;
    } else if (/^[A-Z]/.test(tok)) {
      out += `<span class="tok-type">${tok}</span>`;
    } else {
      out += escapeHtml(tok);
    }
    last = tokenRe.lastIndex;
  }
  out += escapeHtml(codePart.slice(last));
  if (cmtPart) {
    out += `<span class="tok-cmt">${escapeHtml(cmtPart)}</span>`;
  }
  return out || ' ';
}

// ---------------- Profiles & Save State ----------------
// Each profile (custom display name, e.g. "Hiro") owns a full save in
// localStorage — see profiles.js. A pre-profiles legacy save migrates
// into the first profile created. With no profile yet, `state` is an
// in-memory default and nothing is persisted until one is created.
let profilesIndex = loadProfilesIndex(localStorage);
let activeProfile = getActiveProfile(profilesIndex);
let state = activeProfile ? loadProfileState(localStorage, activeProfile.id) : defaultState();

function playerName() {
  return activeProfile?.name || 'Player';
}

function saveState() {
  if (activeProfile) saveProfileState(localStorage, activeProfile.id, state);
}

// ---------------- Initialize Engine & World ----------------
const canvas = document.getElementById('glCanvas');
const engine = new Engine3D(canvas);
if (!TRACK_META[state.track]) state.track = 'beginner';
let activeDistricts = TRACK_META[state.track].districts;
let activeCheatSheet = TRACK_META[state.track].cheatSheet;
const world = buildWorld(engine, activeDistricts);
const sfx = new SoundFX();

let mode = 'title'; // 'title' | 'play' | 'modal'

// Player physics
const player = {
  pos: [0, 0, 5.2],
  vel: [0, 0, 0],
  yaw: Math.PI, // face north toward island center
  onGround: true,
  dashTimer: 0,
  dashCooldown: 0,
  currentIsland: 0,
};

// Camera orbit state
const cam = {
  yaw: 0.0,
  pitch: 0.44,
  dist: 17.5,
  targetDist: 17.5,
  dragging: false,
  dragMoved: false,
  lastX: 0,
  lastY: 0,
  shake: 0,
  pointers: new Map(), // pointerId -> {x, y, startX, startY, type}
  pinchStartDist: 0,
  pinchStartTarget: 0,
  pinchMidX: 0,
  pinchMidY: 0,
};

// Input state
const keys = new Set();
// Analog touch movement (x right, y down/backward), set by the joystick.
const touchMove = { x: 0, y: 0, magnitude: 0 };
let touchPointerId = null; // pointer currently driving the joystick
// Active tap-to-move route: { waypoints, index, destination } or null.
let tapMove = null;
let overviewToastAt = 0;
const coarsePointerQuery = window.matchMedia('(pointer: coarse)');
let touchUIEnabled = coarsePointerQuery.matches;
let activeNode = null;
let nearbyNode = null;
let modalSession = null; // tracks active challenge or boss stage
let cheatTabIdx = 0;

// ---------------- DOM Refs ----------------
const titleOverlay = document.getElementById('titleOverlay');
const versionTag = document.getElementById('versionTag');
if (versionTag) versionTag.textContent = 'v' + JVM_ODYSSEY_VERSION;
const titleStats = document.getElementById('titleStats');
const profileGreeting = document.getElementById('profileGreeting');
const profileList = document.getElementById('profileList');
const profileNameInput = document.getElementById('profileNameInput');
const profileCreateBtn = document.getElementById('profileCreateBtn');
const profileEditCancelBtn = document.getElementById('profileEditCancelBtn');
const profileHint = document.getElementById('profileHint');
const profileExportBtn = document.getElementById('profileExportBtn');
const profileImportBtn = document.getElementById('profileImportBtn');
const profileImportFile = document.getElementById('profileImportFile');
const hud = document.getElementById('hud');
const hudPlayerName = document.getElementById('hudPlayerName');
const btnProfile = document.getElementById('btnProfile');
const btnProfileLabel = document.getElementById('btnProfileLabel');
const rankDot = document.getElementById('rankDot');
const rankName = document.getElementById('rankName');
const streakPill = document.getElementById('streakPill');
const streakVal = document.getElementById('streakVal');
const xpBarFill = document.getElementById('xpBarFill');
const xpText = document.getElementById('xpText');
const masteryText = document.getElementById('masteryText');
const districtDot = document.getElementById('districtDot');
const districtName = document.getElementById('districtName');
const btnPlan = document.getElementById('btnPlan');
const btnPlanLabel = document.getElementById('btnPlanLabel');
const btnTrack = document.getElementById('btnTrack');
const btnReview = document.getElementById('btnReview');
const reviewCount = document.getElementById('reviewCount');
const btnMute = document.getElementById('btnMute');
const interactPrompt = document.getElementById('interactPrompt');
const interactText = document.getElementById('interactText');
const interactSub = document.getElementById('interactSub');
const toastEl = document.getElementById('toast');
const touchControls = document.getElementById('touchControls');
const touchJoystick = document.getElementById('touchJoystick');
const touchJoystickNub = document.getElementById('touchJoystickNub');
const touchJumpBtn = document.getElementById('touchJumpBtn');
const touchDashBtn = document.getElementById('touchDashBtn');
const touchInteractBtn = document.getElementById('touchInteractBtn');

const modalBackdrop = document.getElementById('modalBackdrop');
const modalDistrictTag = document.getElementById('modalDistrictTag');
const modalTypeTag = document.getElementById('modalTypeTag');
const modalXpTag = document.getElementById('modalXpTag');
const modalRephraseTag = document.getElementById('modalRephraseTag');
const modalTitle = document.getElementById('modalTitle');
const bossBar = document.getElementById('bossBar');
const bossStageText = document.getElementById('bossStageText');
const bossHpCells = document.getElementById('bossHpCells');
const lessonBox = document.getElementById('lessonBox');
const lessonText = document.getElementById('lessonText');
const modalPrompt = document.getElementById('modalPrompt');
const codeFilename = document.getElementById('codeFilename');
const codeModeHint = document.getElementById('codeModeHint');
const codeBlock = document.getElementById('codeBlock');
const answerArea = document.getElementById('answerArea');
const feedbackBox = document.getElementById('feedbackBox');
const feedbackVerdict = document.getElementById('feedbackVerdict');
const feedbackXpDelta = document.getElementById('feedbackXpDelta');
const feedbackExplanation = document.getElementById('feedbackExplanation');
const feedbackRankUp = document.getElementById('feedbackRankUp');
const feedbackTip = document.getElementById('feedbackTip');
const feedbackContinueBtn = document.getElementById('feedbackContinueBtn');

const mapBackdrop = document.getElementById('mapBackdrop');
const mapGrid = document.getElementById('mapGrid');
const cheatDrawer = document.getElementById('cheatDrawer');
const cheatTabs = document.getElementById('cheatTabs');
const cheatContent = document.getElementById('cheatContent');
const victoryBackdrop = document.getElementById('victoryBackdrop');
const victoryStats = document.getElementById('victoryStats');

const diagBackdrop = document.getElementById('diagBackdrop');
const diagProgressTag = document.getElementById('diagProgressTag');
const diagTitle = document.getElementById('diagTitle');
const diagProgressFill = document.getElementById('diagProgressFill');
const diagQuestionView = document.getElementById('diagQuestionView');
const diagPrompt = document.getElementById('diagPrompt');
const diagAreaLabel = document.getElementById('diagAreaLabel');
const diagCode = document.getElementById('diagCode');
const diagOptions = document.getElementById('diagOptions');
const diagIdkBtn = document.getElementById('diagIdkBtn');
const diagResultView = document.getElementById('diagResultView');
const diagProfileBadge = document.getElementById('diagProfileBadge');
const diagScoreHeadline = document.getElementById('diagScoreHeadline');
const diagSummaryText = document.getElementById('diagSummaryText');
const diagCoachNote = document.getElementById('diagCoachNote');
const diagBars = document.getElementById('diagBars');
const diagPlanPreview = document.getElementById('diagPlanPreview');
const planDrawer = document.getElementById('planDrawer');
const planProfileBadge = document.getElementById('planProfileBadge');
const planDrawerTitle = document.getElementById('planDrawerTitle');
const planDrawerSummary = document.getElementById('planDrawerSummary');
const planProgressFill = document.getElementById('planProgressFill');
const planProgressText = document.getElementById('planProgressText');
const planPaceFast = document.getElementById('planPaceFast');
const planPaceSteady = document.getElementById('planPaceSteady');
const planStepsList = document.getElementById('planStepsList');

let diagState = { idx: 0, answers: {}, evalResult: null, pace: 'fast' };

// ---------------- Helpers ----------------
let toastTimer = null;
function showToast(msg, dur = 2400) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), dur);
}

// ---------------- Touch / mobile controls ----------------
function enableTouchUI() {
  if (touchUIEnabled && document.body.classList.contains('touch-ui')) return;
  touchUIEnabled = true;
  document.body.classList.add('touch-ui');
}
if (touchUIEnabled) document.body.classList.add('touch-ui');
coarsePointerQuery.addEventListener?.('change', (e) => {
  if (e.matches) enableTouchUI();
});

function resetTouchMove() {
  touchPointerId = null;
  touchMove.x = 0;
  touchMove.y = 0;
  touchMove.magnitude = 0;
  if (touchJoystickNub) touchJoystickNub.style.transform = 'translate(-50%, -50%)';
  touchJoystick?.classList.remove('active');
}

function anyOverlayOpen() {
  return !modalBackdrop.classList.contains('hidden')
    || !mapBackdrop.classList.contains('hidden')
    || !diagBackdrop.classList.contains('hidden')
    || !victoryBackdrop.classList.contains('hidden')
    || !cheatDrawer.classList.contains('hidden')
    || !planDrawer.classList.contains('hidden');
}

let touchControlsVisible = false;
function syncTouchControls() {
  const visible = touchUIEnabled && mode === 'play' && !anyOverlayOpen();
  if (visible !== touchControlsVisible) {
    touchControlsVisible = visible;
    touchControls.classList.toggle('hidden', !visible);
    touchControls.setAttribute('aria-hidden', visible ? 'false' : 'true');
    if (!visible) resetTouchMove();
  }
  if (visible) {
    touchInteractBtn.classList.toggle('hidden', !nearbyNode);
    touchDashBtn.classList.toggle('cooling', player.dashCooldown > 0);
  }
}

function cancelTapMove() {
  tapMove = null;
  hidePathMarkers();
}

function hidePathMarkers() {
  for (const d of world.pathDots) d.visible = false;
  world.destRing.visible = false;
}

function doJump() {
  if (mode !== 'play' || !player.onGround) return false;
  cancelTapMove();
  player.vel[1] = 10.6;
  player.onGround = false;
  sfx.jump();
  engine.spawnBurst([player.pos[0], player.pos[1] + 0.1, player.pos[2]], [0.38, 0.85, 0.98], 8, 3.2, 0.35);
  return true;
}

function doDash() {
  if (mode !== 'play' || player.dashCooldown > 0) return false;
  cancelTapMove();
  player.dashTimer = 0.22;
  player.dashCooldown = 0.95;
  sfx.dash();
  return true;
}

function getRank(xp) {
  let cur = RANKS[0];
  let next = RANKS[1];
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) {
      cur = RANKS[i];
      next = RANKS[i + 1] || null;
    }
  }
  return { cur, next };
}

function trackCounts() {
  const challengeIds = new Set();
  const bossIds = new Set();
  activeDistricts.forEach(d => {
    d.challenges.forEach(c => challengeIds.add(c.id));
    bossIds.add(d.boss.id);
  });
  const doneNodes = state.mastered.filter(id => challengeIds.has(id)).length;
  const doneBosses = state.bossesCleared.filter(id => bossIds.has(id)).length;
  const weakNodes = state.reviewQueue.filter(id => challengeIds.has(id));
  return { doneNodes, doneBosses, weakNodes };
}

function applyTrackToWorld(track) {
  if (!TRACK_META[track]) track = 'beginner';
  state.track = track;
  const meta = TRACK_META[track];
  activeDistricts = meta.districts;
  activeCheatSheet = meta.cheatSheet;
  cheatTabIdx = 0;

  // Sync title picker buttons
  document.querySelectorAll('#titleTrackPicker .track-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.track === track);
  });

  // Sync HUD track button
  btnTrack.textContent = meta.label;
  btnTrack.classList.toggle('fullstack', track === 'fullstack');
  btnTrack.classList.toggle('pro', track === 'pro');

  const cheatTitleEl = document.getElementById('cheatTitle');
  if (cheatTitleEl) cheatTitleEl.textContent = meta.cheatTitle;

  // Rebind every island's floating signpost & nodes to the selected track
  activeDistricts.forEach((d, idx) => {
    const isl = ISLAND_LAYOUT[idx];
    if (world.islandLabels[idx]) {
      engine.updateBillboardText(world.islandLabels[idx], d.shortName || isl.shortName, d.tagline, isl.accentHex);
    }
    const chNodes = world.nodes.filter(n => n.districtId === idx && n.kind === 'challenge');
    chNodes.forEach((n, cIdx) => {
      const ch = d.challenges[cIdx];
      n.id = ch.id;
      n.challenge = ch;
      n.visualState = null; // force crisp billboard refresh
    });
    const bossNode = world.nodes.find(n => n.districtId === idx && n.kind === 'boss');
    if (bossNode) {
      bossNode.id = d.boss.id;
      bossNode.boss = d.boss;
      bossNode.visualState = null;
    }
  });

  saveState();
  updateHUD();
  if (!cheatDrawer.classList.contains('hidden')) renderCheatSheet();
}

function updateHUD() {
  const { cur, next } = getRank(state.xp);
  const { doneNodes, doneBosses, weakNodes } = trackCounts();
  hudPlayerName.textContent = `👤 ${playerName()}`;
  btnProfileLabel.textContent = playerName();
  rankName.textContent = cur.title;
  rankDot.style.background = cur.color;
  rankDot.style.color = cur.color;

  if (next) {
    const pct = Math.min(100, ((state.xp - cur.minXp) / (next.minXp - cur.minXp)) * 100);
    xpBarFill.style.width = `${pct.toFixed(1)}%`;
    xpText.textContent = `${state.xp} / ${next.minXp} XP`;
  } else {
    xpBarFill.style.width = '100%';
    xpText.textContent = `${state.xp} XP (MAX)`;
  }

  masteryText.textContent = `${doneNodes}/30 Nodes • ${doneBosses}/5 Bosses`;

  if (state.streak >= 2) {
    streakPill.classList.remove('hidden');
    streakVal.textContent = state.streak;
  } else {
    streakPill.classList.add('hidden');
  }

  if (weakNodes.length > 0) {
    btnReview.classList.remove('hidden');
    reviewCount.textContent = weakNodes.length;
  } else {
    btnReview.classList.add('hidden');
  }

  const isl = ISLAND_LAYOUT[player.currentIsland];
  const curDistrict = activeDistricts[player.currentIsland];
  districtDot.style.background = isl.accentHex;
  districtName.textContent = curDistrict.name;

  // Sync HUD track pill label
  const meta = TRACK_META[state.track] || TRACK_META.beginner;
  btnTrack.textContent = meta.label;
  btnTrack.classList.toggle('fullstack', state.track === 'fullstack');
  btnTrack.classList.toggle('pro', state.track === 'pro');

  // Sync HUD My Plan / Skill Check pill
  if (state.plan && state.plan.steps?.length) {
    const completed = state.plan.steps.filter(s => isStepDone(s)).length;
    btnPlanLabel.textContent = `My Plan ${completed}/${state.plan.steps.length}`;
    btnPlan.classList.add('has-plan');
  } else {
    btnPlanLabel.textContent = 'Skill Check';
    btnPlan.classList.remove('has-plan');
  }

  // Update title stats if returning player
  if (state.xp > 0) {
    titleStats.innerHTML = `
      <div class="stat-chip"><strong>${escapeHtml(playerName())}</strong> ${cur.title}</div>
      <div class="stat-chip"><strong>${doneNodes}/30</strong> Track Nodes</div>
      <div class="stat-chip"><strong>${doneBosses}/5</strong> Bosses</div>
    `;
  } else {
    titleStats.innerHTML = `
      <div class="stat-chip"><strong>5</strong> Islands</div>
      <div class="stat-chip"><strong>135</strong> Total Challenges</div>
      <div class="stat-chip"><strong>3</strong> Tracks</div>
    `;
  }

  // Update 3D monolith colors & floating label status according to mastery / weak-spot / personalized focus
  const focusSet = new Set(state.plan?.focusIds || []);
  for (const n of world.nodes) {
    if (n.kind === 'challenge') {
      const done = state.mastered.includes(n.id);
      const weak = state.reviewQueue.includes(n.id);
      const focused = !done && !weak && focusSet.has(n.id);
      const visualState = weak ? 'weak' : done ? 'done' : focused ? 'focus' : 'idle';
      if (weak) {
        n.crystal.color = [0.98, 0.36, 0.42];
        n.crystal.emissive = [0.55, 0.12, 0.16];
        n.ring.color = [0.98, 0.36, 0.42];
        n.ring.emissive = [0.55, 0.12, 0.16];
      } else if (done) {
        n.crystal.color = [0.22, 0.88, 0.62];
        n.crystal.emissive = [0.10, 0.46, 0.32];
        n.ring.color = [0.22, 0.88, 0.62];
        n.ring.emissive = [0.10, 0.46, 0.32];
      } else if (focused) {
        n.crystal.color = [1.0, 0.78, 0.18];
        n.crystal.emissive = [0.58, 0.38, 0.06];
        n.ring.color = [1.0, 0.78, 0.18];
        n.ring.emissive = [0.58, 0.38, 0.06];
      } else {
        n.crystal.color = [...n.baseAccent];
        n.crystal.emissive = [n.baseAccent[0]*0.5, n.baseAccent[1]*0.5, n.baseAccent[2]*0.5];
        n.ring.color = [...n.baseAccent];
        n.ring.emissive = [n.baseAccent[0]*0.55, n.baseAccent[1]*0.55, n.baseAccent[2]*0.55];
      }
      if (n.visualState !== visualState) {
        n.visualState = visualState;
        const sub = weak ? '! NEEDS REVIEW' : done ? '✓ MASTERED' : focused ? '★ PLAN FOCUS' : n.challenge.typeLabel;
        const accent = weak ? '#fb7185' : done ? '#34d399' : focused ? '#fbbf24' : n.baseHex;
        engine.updateBillboardText(n.label, n.challenge.shortTitle, sub, accent);
      }
    } else {
      const cleared = state.bossesCleared.includes(n.id);
      const focused = !cleared && focusSet.has(n.id);
      const visualState = cleared ? 'cleared' : focused ? 'boss_focus' : 'boss';
      if (cleared) {
        n.crystal.color = [0.25, 0.90, 0.65];
        n.crystal.emissive = [0.10, 0.48, 0.34];
        n.ring.color = [0.98, 0.80, 0.25];
        n.ring.emissive = [0.45, 0.35, 0.08];
      } else if (focused) {
        n.crystal.color = [1.0, 0.62, 0.14];
        n.crystal.emissive = [0.64, 0.32, 0.06];
        n.ring.color = [1.0, 0.82, 0.24];
        n.ring.emissive = [0.65, 0.48, 0.08];
      } else {
        n.crystal.color = [0.98, 0.35, 0.32];
        n.crystal.emissive = [0.52, 0.12, 0.12];
        n.ring.color = [0.98, 0.38, 0.35];
        n.ring.emissive = [0.65, 0.16, 0.14];
      }
      if (n.visualState !== visualState) {
        n.visualState = visualState;
        engine.updateBillboardText(
          n.label,
          `BOSS: ${n.boss.shortName}`,
          cleared ? '★ INCIDENT CLEARED' : focused ? '★ PLAN BOSS' : '3-Stage Incident',
          cleared ? '#34d399' : focused ? '#fbbf24' : '#fb7185'
        );
      }
    }
  }
}

// Compute ground height under (x, z) across islands & bridges
function sampleGround(x, z) {
  let bestY = null;
  let bestIsland = player.currentIsland;

  for (const isl of ISLAND_LAYOUT) {
    const d = Math.hypot(x - isl.center[0], z - isl.center[2]);
    if (d <= isl.radius - 0.15) {
      if (bestY === null || isl.center[1] > bestY) {
        bestY = isl.center[1];
        bestIsland = isl.id;
      }
    }
  }

  for (const b of world.bridges) {
    const sx = b.start[0], sy = b.start[1], sz = b.start[2];
    const ex = b.end[0], ey = b.end[1], ez = b.end[2];
    const bx = ex - sx, bz = ez - sz;
    const lenSq = bx*bx + bz*bz;
    const t = Math.max(0, Math.min(1, ((x - sx)*bx + (z - sz)*bz) / lenSq));
    const px = sx + bx * t;
    const pz = sz + bz * t;
    const dist = Math.hypot(x - px, z - pz);
    if (dist <= b.width) {
      const py = sy + (ey - sy) * t;
      if (bestY === null || py > bestY) {
        bestY = py;
      }
    }
  }
  return { y: bestY, islandId: bestIsland };
}

function teleportToIsland(idx) {
  const isl = ISLAND_LAYOUT[idx];
  if (!isl) return;
  cancelTapMove();
  player.pos = [isl.center[0], isl.center[1] + 0.5, isl.center[2] + 5.2];
  player.vel = [0, 0, 0];
  player.currentIsland = idx;
  player.yaw = Math.PI;
  cam.yaw = 0;
  sfx.teleport();
  engine.spawnBurst([isl.center[0], isl.center[1] + 1.5, isl.center[2] + 5.2], isl.accent, 28, 7, 0.55);
  updateHUD();
  showToast(`Arrived at ${activeDistricts[idx].name}`);
}

// ---------------- Player Profiles (title screen) ----------------
let editingProfileId = null;

function weakestAreaLabel() {
  const scores = state.lastEval?.scores;
  if (!scores) return null;
  let weakest = null;
  for (const area of SKILL_AREAS) {
    const s = scores[area.key];
    if (s && s.pct < 100 && (!weakest || s.pct < weakest.pct)) {
      weakest = { label: area.label, pct: s.pct };
    }
  }
  return weakest?.label || null;
}

function renderProfileSection() {
  const name = activeProfile?.name || null;
  const greet = greeting(name, {
    isReturning: state.xp > 0 || state.mastered.length > 0,
    xp: state.xp,
  });
  const nudge = name
    ? weakSpotNudge(name, { areaLabel: weakestAreaLabel(), reviewCount: state.reviewQueue.length })
    : null;
  profileGreeting.innerHTML = escapeHtml(greet)
    + (nudge ? `<div class="profile-nudge">${escapeHtml(nudge)}</div>` : '');

  profileList.innerHTML = profilesIndex.profiles.map(p => {
    const pState = p.id === activeProfile?.id ? state : loadProfileState(localStorage, p.id);
    const rank = getRank(pState.xp).cur;
    const isActive = p.id === activeProfile?.id;
    return `
      <div class="profile-row ${isActive ? 'active' : ''}" data-profile-id="${escapeHtml(p.id)}" title="${isActive ? 'Current profile' : 'Switch to this profile'}">
        <span class="profile-avatar">👤</span>
        <span class="profile-meta">
          <span class="profile-name">${escapeHtml(p.name)}</span>
          <span class="profile-sub">${rank.title} • ${pState.xp} XP • ${pState.mastered.length} mastered</span>
        </span>
        ${isActive ? '<span class="profile-active-check">✓</span>' : ''}
        <button class="profile-icon-btn" data-action="edit" title="Rename profile">✎</button>
        <button class="profile-icon-btn danger" data-action="delete" title="Delete profile">🗑</button>
      </div>
    `;
  }).join('');

  profileList.querySelectorAll('.profile-row').forEach(row => {
    const id = row.dataset.profileId;
    row.addEventListener('click', (e) => {
      const action = e.target.closest('[data-action]')?.dataset.action;
      if (action === 'edit') startEditProfile(id);
      else if (action === 'delete') confirmDeleteProfile(id);
      else switchProfile(id);
    });
  });

  if (profilesIndex.profiles.length === 0) {
    profileHint.textContent = hasLegacySave(localStorage)
      ? 'Your existing progress will move into the first profile you create — nothing is lost.'
      : 'Use any handle you like (e.g. Hiro) — it\'s just what the game calls you. Progress saves per profile in this browser.';
  } else if (!editingProfileId) {
    profileHint.textContent = '';
  }
  profileExportBtn.disabled = !activeProfile;
}

// Point the game at a (possibly new) active profile + its save.
function adoptProfile(index, profile, profileState) {
  profilesIndex = index;
  activeProfile = profile;
  state = profileState;
  if (!TRACK_META[state.track]) state.track = 'beginner';
  editingProfileId = null;
  profileNameInput.value = '';
  profileCreateBtn.textContent = '+ New Profile';
  profileEditCancelBtn.classList.add('hidden');
  applyTrackToWorld(state.track);
  renderProfileSection();
}

function switchProfile(profileId) {
  if (profileId === activeProfile?.id) return;
  saveState();
  const index = setActiveProfile(localStorage, profileId);
  if (!index) return;
  const profile = getActiveProfile(index);
  sfx.click();
  adoptProfile(index, profile, loadProfileState(localStorage, profile.id));
  showToast(greeting(profile.name, { isReturning: state.xp > 0, xp: state.xp }));
}

function submitProfileName() {
  const rawName = profileNameInput.value;
  if (editingProfileId) {
    const index = renameProfile(localStorage, editingProfileId, rawName);
    if (!index) {
      profileHint.textContent = 'Type a name first — any handle works.';
      profileNameInput.focus();
      return;
    }
    const profile = getActiveProfile(index);
    sfx.click();
    adoptProfile(index, profile, state);
    showToast(`Name updated — hello, ${profile.name}!`);
    return;
  }

  const pickedTrack = state.track;
  const result = createProfile(localStorage, rawName);
  if (!result) {
    profileHint.textContent = 'Type a name first — any handle works, like Hiro.';
    profileNameInput.focus();
    return;
  }
  if (!result.migrated) {
    // Fresh profile: keep the track picked on the title screen.
    result.state.track = pickedTrack;
    saveProfileState(localStorage, result.profile.id, result.state);
  }
  sfx.fanfare();
  adoptProfile(result.index, result.profile, result.state);
  showToast(result.migrated
    ? `Welcome, ${result.profile.name} — your existing progress moved into this profile!`
    : greeting(result.profile.name, { isReturning: false, xp: 0 }));
}

function startEditProfile(profileId) {
  const profile = profilesIndex.profiles.find(p => p.id === profileId);
  if (!profile) return;
  editingProfileId = profileId;
  profileNameInput.value = profile.name;
  profileCreateBtn.textContent = 'Save Name';
  profileEditCancelBtn.classList.remove('hidden');
  profileHint.textContent = `Renaming "${profile.name}" — progress stays exactly as-is.`;
  profileNameInput.focus();
  profileNameInput.select();
}

function cancelEditProfile() {
  editingProfileId = null;
  profileNameInput.value = '';
  profileCreateBtn.textContent = '+ New Profile';
  profileEditCancelBtn.classList.add('hidden');
  renderProfileSection();
}

function confirmDeleteProfile(profileId) {
  const profile = profilesIndex.profiles.find(p => p.id === profileId);
  if (!profile) return;
  if (!confirm(`Delete profile "${profile.name}" and all of its progress? This can't be undone.`)) return;
  const wasActive = profileId === activeProfile?.id;
  const index = deleteProfile(localStorage, profileId);
  const next = getActiveProfile(index);
  sfx.click();
  if (wasActive) {
    adoptProfile(index, next, next ? loadProfileState(localStorage, next.id) : defaultState());
  } else {
    profilesIndex = index;
    renderProfileSection();
  }
  showToast(`Profile "${profile.name}" deleted.`);
}

// Gate for Enter / Skill Check: a profile must exist so progress has a
// home. If a name is typed but not submitted, create it on the spot.
// Quick Ref is never gated.
function ensureProfile() {
  if (activeProfile) return true;
  if (profileNameInput.value.trim()) {
    submitProfileName();
    return !!activeProfile;
  }
  profileHint.textContent = 'Pick a name first — any handle works, like Hiro. Your progress saves under it.';
  profileNameInput.focus();
  return false;
}

profileCreateBtn.addEventListener('click', submitProfileName);
profileEditCancelBtn.addEventListener('click', cancelEditProfile);
profileNameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    submitProfileName();
  }
});

profileExportBtn.addEventListener('click', () => {
  if (!activeProfile) return;
  saveState();
  const blob = new Blob([serializeProfileExport(activeProfile, state)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `jvm-odyssey-${activeProfile.name.replace(/[^A-Za-z0-9_-]+/g, '_')}-save.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast(`Save exported for ${activeProfile.name} — import it on the other copy to carry progress over.`);
});

profileImportBtn.addEventListener('click', () => profileImportFile.click());
profileImportFile.addEventListener('change', async () => {
  const file = profileImportFile.files?.[0];
  profileImportFile.value = '';
  if (!file) return;
  saveState();
  const result = importProfile(localStorage, await file.text());
  if (!result) {
    showToast('That file doesn\'t look like a JVM Odyssey save export.');
    return;
  }
  sfx.fanfare();
  adoptProfile(result.index, result.profile, result.state);
  showToast(`Imported profile "${result.profile.name}" — welcome back!`);
});

// HUD profile button: back to the title screen to switch/rename profiles.
btnProfile.addEventListener('click', () => {
  saveState();
  keys.clear();
  cheatDrawer.classList.add('hidden');
  planDrawer.classList.add('hidden');
  hud.classList.add('hidden');
  titleOverlay.classList.remove('hidden');
  mode = 'title';
  sfx.click();
  renderProfileSection();
});

// ---------------- Challenge & Boss Modal Logic ----------------
function renderCode(code, { clickableBug = false, allowBlank = false } = {}) {
  const lines = code.split('\n');
  codeBlock.innerHTML = lines.map((line, i) => {
    const cls = clickableBug ? 'code-line clickable' : 'code-line';
    return `<div class="${cls}" data-line="${i}"><span class="line-num">${i + 1}</span><span class="line-text">${highlightJavaLine(line, allowBlank)}</span></div>`;
  }).join('');
}

function openChallengeNode(node, { viaReview = false } = {}) {
  cancelTapMove();
  activeNode = node;
  mode = 'modal';
  keys.clear();
  sfx.openNode();
  modalBackdrop.classList.remove('hidden');
  feedbackBox.classList.add('hidden');
  modalRephraseTag.classList.add('hidden');
  answerArea.innerHTML = '';

  const district = activeDistricts[node.districtId];
  modalDistrictTag.textContent = district.name;

  if (node.kind === 'challenge') {
    const ch = node.challenge;
    modalSession = { kind: 'challenge', challenge: ch, node, answered: false };
    bossBar.classList.add('hidden');
    modalTypeTag.textContent = ch.typeLabel;
    modalXpTag.textContent = state.mastered.includes(ch.id) ? 'MASTERED (+40 XP refresh)' : `+${ch.xp} XP`;
    modalTitle.textContent = ch.title;
    codeFilename.textContent = `${ch.shortTitle.replace(/[^A-Za-z0-9]/g, '')}.java`;
    renderStep(ch);
    maybeRephraseReviewQuestion(ch, viaReview);
  } else {
    const boss = node.boss;
    modalSession = { kind: 'boss', boss, node, stageIdx: 0, mistakes: 0, answered: false };
    bossBar.classList.remove('hidden');
    modalTypeTag.textContent = 'BOSS INCIDENT';
    modalXpTag.textContent = state.bossesCleared.includes(boss.id) ? 'CLEARED (+120 XP)' : '+450 XP';
    modalTitle.textContent = boss.title;
    codeFilename.textContent = `Incident_${boss.shortName.replace(/\s+/g, '')}.java`;
    updateBossBar(0);
    renderStep(boss.stages[0]);
    showToast(bossTaunt(playerName(), boss.shortName), 3200);
  }
}

// Review-queue questions get AI-reworded (same concept, same correct
// answer) so they can't be passed by recognition. The original renders
// immediately; if a validated rephrase comes back before the player
// answers, it swaps in with a small "↻ rephrased" tag. Any failure —
// offline, local server with no /api, quota spent — keeps the original.
function maybeRephraseReviewQuestion(ch, viaReview) {
  const isReviewQuestion = viaReview || state.reviewQueue.includes(ch.id);
  if (!isReviewQuestion || !isRephraseable(ch)) return;
  const session = modalSession;
  modalRephraseTag.textContent = '↻ rewording…';
  modalRephraseTag.classList.remove('hidden');
  fetchRephrased(ch).then(rephrased => {
    if (modalSession !== session) return; // modal closed / moved on
    if (rephrased && !session.answered) {
      renderStep(rephrased);
      modalRephraseTag.textContent = '↻ rephrased';
      modalRephraseTag.classList.remove('hidden');
    } else {
      modalRephraseTag.classList.add('hidden');
    }
  });
}

function updateBossBar(stageIdx) {
  const remaining = 3 - stageIdx;
  bossStageText.textContent = `Stage ${Math.min(3, stageIdx + 1)} / 3`;
  const cells = bossHpCells.querySelectorAll('.hp-cell');
  cells.forEach((c, i) => c.classList.toggle('active', i < remaining));
}

function renderStep(step) {
  if (step.filename) {
    codeFilename.textContent = step.filename;
  }
  modalSession.answered = false;
  feedbackBox.classList.add('hidden');
  feedbackRankUp.classList.add('hidden');
  if (step.lesson) {
    lessonBox.classList.remove('hidden');
    lessonText.innerHTML = formatProse(step.lesson);
  } else {
    lessonBox.classList.add('hidden');
  }
  modalPrompt.innerHTML = formatProse(step.prompt);
  answerArea.innerHTML = '';

  if (step.kind === 'mcq') {
    codeModeHint.textContent = '';
    renderCode(step.code);
    const grid = document.createElement('div');
    grid.className = 'options-grid';
    step.options.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.className = 'opt-btn';
      btn.innerHTML = `<span class="opt-key">${i + 1}</span><span>${escapeHtml(opt)}</span>`;
      btn.addEventListener('click', () => handleMCQ(step, i, grid));
      grid.appendChild(btn);
    });
    answerArea.appendChild(grid);
  } else if (step.kind === 'fill') {
    codeModeHint.textContent = 'Fill in ???';
    renderCode(step.code, { allowBlank: true });
    const row = document.createElement('div');
    row.className = 'fill-row';
    const input = document.createElement('input');
    input.className = 'fill-input';
    input.type = 'text';
    input.placeholder = `Type Java ${step.blankPlaceholder || 'code'}...`;
    input.autocomplete = 'off';
    input.spellcheck = false;

    const submit = document.createElement('button');
    submit.className = 'btn btn-primary';
    submit.textContent = 'Compile & Check';

    const hintBtn = document.createElement('button');
    hintBtn.className = 'btn btn-ghost';
    hintBtn.textContent = 'Hint';

    let hintEl = null;
    hintBtn.addEventListener('click', () => {
      sfx.click();
      if (!hintEl && step.hint) {
        hintEl = document.createElement('div');
        hintEl.className = 'hint-text';
        hintEl.textContent = `💡 Hint: ${step.hint}`;
        answerArea.appendChild(hintEl);
      }
      input.focus();
    });

    const check = () => {
      if (modalSession.answered) return;
      const val = input.value.trim();
      if (!val) return;
      const ok = step.accepted.some(a => a.toLowerCase() === val.toLowerCase());
      input.disabled = true;
      submit.disabled = true;
      hintBtn.disabled = true;
      // Reveal filled token visually inside code snippet
      const blank = codeBlock.querySelector('.code-blank-chip');
      if (blank) {
        blank.textContent = ok ? val : step.accepted[0];
        blank.style.borderColor = ok ? '#34d399' : '#fb7185';
        blank.style.color = ok ? '#6ee7b7' : '#fda4af';
      }
      finishStep(ok, step, ok ? null : `Expected: \`${step.accepted[0]}\``);
    };

    submit.addEventListener('click', check);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        check();
      }
    });

    row.append(input, submit, hintBtn);
    answerArea.appendChild(row);
    // Steady Guided Pace automatically reveals helpful hints right away
    if (state.plan?.alwaysShowHints && step.hint) {
      hintEl = document.createElement('div');
      hintEl.className = 'hint-text';
      hintEl.textContent = `🌿 Guided Hint: ${step.hint}`;
      answerArea.appendChild(hintEl);
    }
    setTimeout(() => input.focus(), 40);
  } else if (step.kind === 'bug') {
    codeModeHint.textContent = 'Click the buggy line ↑';
    renderCode(step.code, { clickableBug: true });
    const instr = document.createElement('div');
    instr.className = 'bug-instruction';
    instr.textContent = '🕵 Code Review Mode: Hover and click the exact line above that contains the bug.';
    answerArea.appendChild(instr);

    const lineEls = codeBlock.querySelectorAll('.code-line');
    lineEls.forEach(el => {
      el.addEventListener('click', () => {
        if (modalSession.answered) return;
        const picked = Number(el.dataset.line);
        const ok = picked === step.bugLine;
        lineEls.forEach(l => l.classList.remove('clickable'));
        if (ok) {
          el.classList.add('picked-correct');
        } else {
          el.classList.add('picked-wrong');
          const rightEl = codeBlock.querySelector(`.code-line[data-line="${step.bugLine}"]`);
          if (rightEl) rightEl.classList.add('picked-correct');
        }
        finishStep(ok, step, ok ? null : `Bug was on line ${step.bugLine + 1}.`);
      });
    });
  }
}

function handleMCQ(step, pickedIdx, grid) {
  if (modalSession.answered) return;
  const ok = pickedIdx === step.answer;
  const buttons = grid.querySelectorAll('.opt-btn');
  buttons.forEach((b, i) => {
    b.disabled = true;
    if (i === step.answer) b.classList.add('correct');
    else if (i === pickedIdx && !ok) b.classList.add('wrong');
  });
  finishStep(ok, step);
}

function finishStep(ok, step, extraPrefix = null) {
  modalSession.answered = true;
  feedbackBox.classList.remove('hidden');
  feedbackBox.classList.toggle('bad', !ok);
  const rankBefore = getRank(state.xp).cur;

  let xpGain = 0;
  if (ok) {
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const mult = 1 + Math.min(state.streak - 1, 5) * 0.1;

    if (modalSession.kind === 'challenge') {
      const ch = modalSession.challenge;
      const already = state.mastered.includes(ch.id);
      xpGain = Math.round((already ? 40 : ch.xp) * mult);
      state.xp += xpGain;
      if (!already) state.mastered.push(ch.id);
      state.reviewQueue = state.reviewQueue.filter(id => id !== ch.id);
      sfx.correct(state.streak);
      engine.spawnBurst(modalSession.node.hitCenter, [0.22, 0.92, 0.65], 34, 7.5, 0.6);
      feedbackVerdict.textContent = correctPraise(playerName(), state.streak);
    } else {
      // Boss hit
      xpGain = Math.round(90 * mult);
      state.xp += xpGain;
      cam.shake = 0.25;
      sfx.bossHit();
      engine.spawnBurst(modalSession.node.hitCenter, [1.0, 0.72, 0.24], 38, 8.5, 0.68);
      const isFinalStage = modalSession.stageIdx === 2;
      if (isFinalStage) {
        const bId = modalSession.boss.id;
        const already = state.bossesCleared.includes(bId);
        const bonus = already ? 120 : 450;
        state.xp += bonus;
        xpGain += bonus;
        if (!already) state.bossesCleared.push(bId);
        updateBossBar(3);
        sfx.fanfare();
        engine.spawnBurst(modalSession.node.hitCenter, [0.35, 0.95, 0.72], 58, 10, 0.75);
        feedbackVerdict.textContent = bossDefeated(playerName(), modalSession.boss.shortName);
      } else {
        feedbackVerdict.textContent = bossStageClear(playerName(), modalSession.stageIdx);
      }
    }
    feedbackXpDelta.textContent = `+${xpGain} XP`;
  } else {
    state.streak = 0;
    sfx.wrong();
    cam.shake = 0.18;
    if (modalSession.kind === 'challenge') {
      const id = modalSession.challenge.id;
      if (!state.reviewQueue.includes(id)) state.reviewQueue.push(id);
      feedbackVerdict.textContent = incorrectEncouragement(playerName());
    } else {
      modalSession.mistakes += 1;
      feedbackVerdict.textContent = incorrectEncouragement(playerName(), { isBoss: true });
    }
    feedbackXpDelta.textContent = extraPrefix || 'No worries — progress kept';
  }

  const rankAfter = getRank(state.xp).cur;
  if (ok && rankAfter.title !== rankBefore.title) {
    feedbackRankUp.textContent = rankUp(playerName(), rankAfter.title);
    feedbackRankUp.classList.remove('hidden');
  } else {
    feedbackRankUp.classList.add('hidden');
  }

  feedbackExplanation.innerHTML = formatProse(step.explanation || '');
  if (step.modernTip) {
    feedbackTip.classList.remove('hidden');
    feedbackTip.innerHTML = `<strong>Modern Java Tip:</strong> ${formatProse(step.modernTip)}`;
  } else {
    feedbackTip.classList.add('hidden');
  }

  if (modalSession.kind === 'boss' && modalSession.stageIdx < 2) {
    feedbackContinueBtn.textContent = 'Next Stage →';
  } else {
    feedbackContinueBtn.textContent = 'Return to Archipelago →';
  }

  saveState();
  updateHUD();
  if (!planDrawer.classList.contains('hidden')) renderPlanDrawer();
}

function advanceModal() {
  if (!modalSession) return;
  if (modalSession.kind === 'boss' && modalSession.stageIdx < 2) {
    modalSession.stageIdx += 1;
    updateBossBar(modalSession.stageIdx);
    renderStep(modalSession.boss.stages[modalSession.stageIdx]);
    return;
  }
  closeModal();
  // Celebrate if all 5 bosses cleared on current track!
  const { doneNodes, doneBosses } = trackCounts();
  if (doneBosses === 5 && !state.victoryShown[state.track]) {
    state.victoryShown[state.track] = true;
    saveState();
    sfx.fanfare();
    const isBeg = state.track === 'beginner';
    const isFS = state.track === 'fullstack';
    document.querySelector('#victoryBackdrop h2').textContent = isBeg
      ? 'Java Basics Mastered! Keep Going?'
      : isFS
        ? 'Full-Stack Java Architect Unlocked!'
        : 'Principal Java Architect Unlocked!';
    document.querySelector('#victoryBackdrop .modal-prompt').textContent = `${victoryLine(playerName())} ` + (isBeg
      ? 'Awesome job shaking off the rust! Try switching to 🌐 Full-Stack Java or 🔥 Pro Track next.'
      : isFS
        ? 'You mastered REST, Spring Boot, SQL/JPA, React integration, Auth, Testing & Docker! Try 🔥 Pro Track for JVM internals next.'
        : 'You sharpened your Java instincts back to principal level.');
    victoryStats.innerHTML = `
      <div class="stat-chip"><strong>${state.xp}</strong> XP</div>
      <div class="stat-chip"><strong>${doneNodes}/30</strong> Mastered</div>
      <div class="stat-chip"><strong>${state.bestStreak}</strong> Best Streak</div>
    `;
    victoryBackdrop.classList.remove('hidden');
    mode = 'modal';
  }
}

function closeModal() {
  modalBackdrop.classList.add('hidden');
  modalSession = null;
  activeNode = null;
  mode = titleOverlay.classList.contains('hidden') ? 'play' : 'title';
}

// ---------------- District Map & Cheat Sheet ----------------
function openMap() {
  if (mode === 'title') return;
  mode = 'modal';
  keys.clear();
  mapGrid.innerHTML = activeDistricts.map((d, i) => {
    const isl = ISLAND_LAYOUT[i];
    const pips = d.challenges.map(c => {
      const cls = state.reviewQueue.includes(c.id) ? 'pip weak' : state.mastered.includes(c.id) ? 'pip done' : 'pip';
      return `<span class="${cls}" title="${c.shortTitle}"></span>`;
    }).join('');
    const bossDone = state.bossesCleared.includes(d.boss.id);
    return `
      <div class="district-card ${player.currentIsland === i ? 'current' : ''}" data-isl="${i}">
        <div class="dc-head">
          <div class="dc-title" style="color:${isl.accentHex}">${d.shortName || isl.shortName}</div>
        </div>
        <div class="dc-tag">${d.tagline}</div>
        <div class="dc-pips">
          ${pips}
          <span class="pip boss ${bossDone ? 'done' : ''}">${bossDone ? '★ BOSS' : 'BOSS'}</span>
        </div>
      </div>
    `;
  }).join('');
  mapGrid.querySelectorAll('.district-card').forEach(card => {
    card.addEventListener('click', () => {
      const idx = Number(card.dataset.isl);
      closeMap();
      teleportToIsland(idx);
    });
  });
  mapBackdrop.classList.remove('hidden');
}

function closeMap() {
  mapBackdrop.classList.add('hidden');
  mode = titleOverlay.classList.contains('hidden') ? 'play' : 'title';
}

function renderCheatSheet() {
  cheatTabs.innerHTML = activeCheatSheet.map((t, i) =>
    `<button class="cheat-tab ${i === cheatTabIdx ? 'active' : ''}" data-idx="${i}">${t.tab}</button>`
  ).join('');
  cheatTabs.querySelectorAll('.cheat-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      cheatTabIdx = Number(btn.dataset.idx);
      sfx.click();
      renderCheatSheet();
    });
  });
  cheatContent.innerHTML = activeCheatSheet[cheatTabIdx].items.map(it => `
    <div class="cheat-item">
      <div class="cheat-item-title">${it.title}</div>
      <pre>${escapeHtml(it.code)}</pre>
      <p>${escapeHtml(it.note)}</p>
    </div>
  `).join('');
}

function toggleCheatDrawer(force) {
  const show = force !== undefined ? force : cheatDrawer.classList.contains('hidden');
  cheatDrawer.classList.toggle('hidden', !show);
  if (show) {
    planDrawer.classList.add('hidden');
    renderCheatSheet();
    sfx.click();
  }
}

// ---------------- Event Listeners ----------------
document.getElementById('startBtn').addEventListener('click', () => {
  if (!ensureProfile()) return;
  sfx.unlock();
  sfx.fanfare();
  titleOverlay.classList.add('hidden');
  hud.classList.remove('hidden');
  mode = 'play';
  updateHUD();
  engine.spawnBurst([0, 1.8, 5.2], [0.22, 0.88, 0.65], 32, 6, 0.55);
  showToast(startToast(playerName()));
  const nudge = weakSpotNudge(playerName(), {
    areaLabel: weakestAreaLabel(),
    reviewCount: state.reviewQueue.length,
  });
  if (nudge) {
    setTimeout(() => { if (mode === 'play') showToast(nudge, 3600); }, 3000);
  }
});

document.getElementById('quickRefStartBtn').addEventListener('click', () => toggleCheatDrawer(true));
document.getElementById('btnCheat').addEventListener('click', () => toggleCheatDrawer());
document.getElementById('cheatCloseBtn').addEventListener('click', () => toggleCheatDrawer(false));

document.getElementById('btnMap').addEventListener('click', openMap);
document.getElementById('mapCloseBtn').addEventListener('click', closeMap);
document.getElementById('mapDoneBtn').addEventListener('click', closeMap);

document.getElementById('resetProgressBtn').addEventListener('click', () => {
  if (!confirm(`Reset ALL progress for profile "${playerName()}"? Other profiles are untouched.`)) return;
  state = defaultState();
  saveState();
  applyTrackToWorld(state.track);
  closeMap();
  teleportToIsland(0);
  showToast(`Progress reset — fresh start, ${playerName()}!`);
});

document.querySelectorAll('#titleTrackPicker .track-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    sfx.click();
    applyTrackToWorld(btn.dataset.track);
  });
});

btnTrack.addEventListener('click', () => {
  sfx.teleport();
  const next = TRACK_ORDER[(TRACK_ORDER.indexOf(state.track) + 1) % TRACK_ORDER.length];
  applyTrackToWorld(next);
  showToast(TRACK_META[next].toast);
});

document.getElementById('btnReview').addEventListener('click', () => {
  const { weakNodes } = trackCounts();
  if (!weakNodes.length) return;
  const node = world.nodes.find(n => n.id === weakNodes[0]);
  if (node) openChallengeNode(node, { viaReview: true });
});

btnMute.addEventListener('click', () => {
  const muted = sfx.toggleMute();
  btnMute.textContent = muted ? '🔇' : '🔊';
});

// ---------------- Diagnostic Skill Check & Personalized Plan ----------------
function isStepDone(step) {
  return step.isBoss
    ? state.bossesCleared.includes(step.id)
    : state.mastered.includes(step.id);
}

function openDiagnostic() {
  sfx.openNode();
  diagState = { idx: 0, answers: {}, evalResult: null, pace: 'fast' };
  mode = 'modal';
  keys.clear();
  diagBackdrop.classList.remove('hidden');
  diagQuestionView.classList.remove('hidden');
  diagResultView.classList.add('hidden');
  planDrawer.classList.add('hidden');
  renderDiagQuestion();
}

function closeDiagnostic() {
  diagBackdrop.classList.add('hidden');
  mode = titleOverlay.classList.contains('hidden') ? 'play' : 'title';
}

function renderDiagQuestion() {
  const q = DIAGNOSTIC_QUESTIONS[diagState.idx];
  const area = SKILL_AREAS.find(a => a.key === q.area);
  const total = DIAGNOSTIC_QUESTIONS.length;
  diagProgressTag.textContent = `${diagState.idx + 1} / ${total}`;
  diagTitle.textContent = `${area.icon} ${area.label}`;
  diagProgressFill.style.width = `${((diagState.idx) / total) * 100}%`;
  diagPrompt.innerHTML = formatProse(q.prompt);
  diagAreaLabel.textContent = `${area.label} • ${q.level.toUpperCase()}`;
  diagCode.innerHTML = q.code.split('\n').map((line, i) =>
    `<div class="code-line"><span class="line-num">${i + 1}</span><span class="line-text">${highlightJavaLine(line)}</span></div>`
  ).join('');
  diagOptions.innerHTML = '';
  q.options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'opt-btn';
    btn.innerHTML = `<span class="opt-key">${i + 1}</span><span>${formatProse(opt)}</span>`;
    btn.addEventListener('click', () => {
      sfx.click();
      diagState.answers[q.id] = i;
      nextDiagStep();
    });
    diagOptions.appendChild(btn);
  });
}

function nextDiagStep() {
  diagState.idx += 1;
  if (diagState.idx >= DIAGNOSTIC_QUESTIONS.length) {
    showDiagResults();
  } else {
    renderDiagQuestion();
  }
}

function showDiagResults() {
  sfx.fanfare();
  diagState.evalResult = evaluateDiagnostic(diagState.answers);
  diagProgressTag.textContent = 'COMPLETE';
  diagTitle.textContent = 'Your Personalized Assessment';
  diagProgressFill.style.width = '100%';
  diagQuestionView.classList.add('hidden');
  diagResultView.classList.remove('hidden');

  const ev = diagState.evalResult;
  diagProfileBadge.textContent = ev.profileLabel.toUpperCase();
  diagScoreHeadline.textContent = `${ev.totalCorrect} / ${ev.totalQuestions} (${ev.overallPct}%) — Your Custom Path Is Ready`;
  diagSummaryText.textContent = ev.summary;
  diagCoachNote.innerHTML = `
    <div class="coach-line-win">✨ ${escapeHtml(ev.strengthNote)}</div>
    <div class="coach-line-next">🧭 ${escapeHtml(ev.growthNote)}</div>
  `;

  diagBars.innerHTML = SKILL_AREAS.map(a => {
    const s = ev.scores[a.key];
    const barCol = s.pct === 100 ? '#34d399' : s.pct >= 50 ? '#fbbf24' : '#38bdf8';
    const tag = s.pct === 100 ? 'Nailed it ✓' : s.pct >= 50 ? 'Light polish' : 'Quick win';
    return `
      <div class="skill-bar-item">
        <div class="sb-top">
          <span>${a.icon} ${a.label}</span>
          <span style="color:${barCol}">${s.correct}/${s.total} • ${tag}</span>
        </div>
        <div class="sb-track">
          <div class="sb-fill" style="width:${Math.max(10, s.pct)}%;background:${barCol}"></div>
        </div>
      </div>
    `;
  }).join('');

  renderDiagPlanPreview();
}

function renderDiagPlanPreview() {
  const previewPlan = buildPersonalizedPlan(diagState.evalResult, diagState.pace);
  document.querySelectorAll('#diagPacePicker .pace-card').forEach(c => {
    c.classList.toggle('active', c.dataset.pace === diagState.pace);
  });
  diagPlanPreview.innerHTML = previewPlan.steps.map(s =>
    `<span class="preview-chip">★ ${escapeHtml(s.title)}</span>`
  ).join('');
}

function applyCustomPlanAndLaunch(pace) {
  state.lastEval = diagState.evalResult;
  state.plan = buildPersonalizedPlan(diagState.evalResult, pace);
  saveState();

  titleOverlay.classList.add('hidden');
  hud.classList.remove('hidden');
  diagBackdrop.classList.add('hidden');
  mode = 'play';

  applyTrackToWorld(state.plan.startTrack);
  const firstStep = state.plan.steps.find(s => !isStepDone(s)) || state.plan.steps[0];
  if (firstStep) {
    teleportToIsland(firstStep.districtId);
  }
  renderPlanDrawer();
  planDrawer.classList.remove('hidden');
  sfx.fanfare();
  showToast(
    pace === 'fast'
      ? `⚡ Fast-Track active, ${playerName()}! Follow golden ★ FOCUS crystals.`
      : `🌿 Steady Pace active, ${playerName()}! Quick Lessons & hints enabled.`
  );
}

function launchPlanStep(step) {
  if (!step) return;
  planDrawer.classList.add('hidden');
  if (state.track !== step.track) {
    applyTrackToWorld(step.track);
  }
  teleportToIsland(step.districtId);
  const node = world.nodes.find(n => n.id === step.id);
  if (node) {
    setTimeout(() => openChallengeNode(node), 120);
  }
}

function renderPlanDrawer() {
  if (!state.plan || !state.plan.steps?.length) return;
  const p = state.plan;
  const doneCount = p.steps.filter(s => isStepDone(s)).length;
  const pct = Math.round((doneCount / p.steps.length) * 100);
  planProfileBadge.textContent = p.pace === 'fast' ? '⚡ FAST-TRACK PLAN' : '🌿 STEADY GUIDED PLAN';
  planDrawerTitle.textContent = p.profileLabel;
  planDrawerSummary.textContent = p.strengthNote
    ? `${p.strengthNote} ${p.growthNote || ''}`
    : p.summary;
  planProgressFill.style.width = `${pct}%`;
  planProgressText.textContent = `${doneCount} / ${p.steps.length}`;
  planPaceFast.classList.toggle('active', p.pace === 'fast');
  planPaceSteady.classList.toggle('active', p.pace === 'steady');

  const trackTag = { beginner: 'BEGINNER', fullstack: 'FULL-STACK', pro: 'PRO' };
  planStepsList.innerHTML = p.steps.map((s, idx) => {
    const done = isStepDone(s);
    return `
      <div class="plan-step-card ${done ? 'done' : ''}" data-idx="${idx}">
        <span class="step-check">${done ? '✓' : idx + 1}</span>
        <div class="step-meta">
          <div class="step-title">${escapeHtml(s.title)}</div>
          <div class="step-sub">${escapeHtml(s.why)}</div>
        </div>
        <span class="step-track-badge">${trackTag[s.track] || s.track}</span>
      </div>
    `;
  }).join('');
  planStepsList.querySelectorAll('.plan-step-card').forEach(el => {
    el.addEventListener('click', () => {
      launchPlanStep(p.steps[Number(el.dataset.idx)]);
    });
  });
}

function togglePlanDrawer(force) {
  if (!state.plan) {
    openDiagnostic();
    return;
  }
  const show = force !== undefined ? force : planDrawer.classList.contains('hidden');
  planDrawer.classList.toggle('hidden', !show);
  if (show) {
    cheatDrawer.classList.add('hidden');
    renderPlanDrawer();
    sfx.click();
  }
}

document.getElementById('startDiagBtn').addEventListener('click', () => {
  if (ensureProfile()) openDiagnostic();
});
document.getElementById('diagCloseBtn').addEventListener('click', closeDiagnostic);
diagIdkBtn.addEventListener('click', () => {
  sfx.click();
  nextDiagStep();
});
document.getElementById('diagRetakeBtn').addEventListener('click', openDiagnostic);
document.querySelectorAll('#diagPacePicker .pace-card').forEach(card => {
  card.addEventListener('click', () => {
    sfx.click();
    diagState.pace = card.dataset.pace;
    renderDiagPlanPreview();
  });
});
document.getElementById('diagApplyBtn').addEventListener('click', () => {
  applyCustomPlanAndLaunch(diagState.pace);
});

btnPlan.addEventListener('click', () => togglePlanDrawer());
document.getElementById('planCloseBtn').addEventListener('click', () => togglePlanDrawer(false));
document.getElementById('planRetakeBtn').addEventListener('click', () => {
  planDrawer.classList.add('hidden');
  openDiagnostic();
});
document.getElementById('planClearBtn').addEventListener('click', () => {
  state.plan = null;
  saveState();
  planDrawer.classList.add('hidden');
  updateHUD();
  showToast('Custom plan cleared — explore freely!');
});
document.getElementById('planNextBtn').addEventListener('click', () => {
  if (!state.plan) return;
  const next = state.plan.steps.find(s => !isStepDone(s)) || state.plan.steps[0];
  launchPlanStep(next);
});
planPaceFast.addEventListener('click', () => {
  if (!state.lastEval) return;
  state.plan = buildPersonalizedPlan(state.lastEval, 'fast');
  saveState();
  updateHUD();
  renderPlanDrawer();
  sfx.click();
});
planPaceSteady.addEventListener('click', () => {
  if (!state.lastEval) return;
  state.plan = buildPersonalizedPlan(state.lastEval, 'steady');
  saveState();
  updateHUD();
  renderPlanDrawer();
  sfx.click();
});

document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
feedbackContinueBtn.addEventListener('click', advanceModal);
interactPrompt.addEventListener('click', () => {
  if (nearbyNode && mode === 'play') openChallengeNode(nearbyNode);
});

document.getElementById('victoryCloseBtn').addEventListener('click', () => {
  victoryBackdrop.classList.add('hidden');
  mode = 'play';
});

window.addEventListener('resize', () => engine.resize());

window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') {
    if (e.key === 'Escape') closeModal();
    return;
  }

  const k = e.key.toLowerCase();
  if (k === 'escape') {
    if (!planDrawer.classList.contains('hidden')) togglePlanDrawer(false);
    else if (!cheatDrawer.classList.contains('hidden')) toggleCheatDrawer(false);
    else if (!diagBackdrop.classList.contains('hidden')) closeDiagnostic();
    else if (!mapBackdrop.classList.contains('hidden')) closeMap();
    else if (!modalBackdrop.classList.contains('hidden')) closeModal();
    return;
  }

  if (mode === 'modal') {
    if (!modalBackdrop.classList.contains('hidden') && modalSession) {
      if (e.key === 'Enter' && modalSession.answered) {
        e.preventDefault();
        advanceModal();
      } else if (!modalSession.answered && ['1','2','3','4'].includes(k)) {
        const idx = Number(k) - 1;
        const buttons = answerArea.querySelectorAll('.opt-btn');
        if (buttons[idx]) buttons[idx].click();
      }
    }
    return;
  }

  if (k === 'p') { togglePlanDrawer(); return; }
  if (k === 'c') { toggleCheatDrawer(); return; }
  if (k === 'm') {
    if (mapBackdrop.classList.contains('hidden')) openMap();
    else closeMap();
    return;
  }

  if (mode !== 'play') return;

  keys.add(k);
  if (k === ' ') {
    e.preventDefault();
    doJump();
  }
  if (k === 'shift') doDash();
  if ((k === 'f' || k === 'enter') && nearbyNode) {
    openChallengeNode(nearbyNode);
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.key.toLowerCase());
});

// ---------------- Pointer orbit / tap-pick / pinch zoom ----------------
// One pointer (mouse or finger) drags to orbit; a short tap/click with
// little travel picks a crystal; two touch pointers pinch to zoom while
// their midpoint can still orbit. Joystick/buttons use their own pointer
// captures, so all of these can happen at the same time.
function pickNodeAt(clientX, clientY) {
  const ray = engine.screenToRay(clientX, clientY);
  if (!ray) return;
  let bestNode = null;
  let bestT = Infinity;
  for (const n of world.nodes) {
    const cx = n.hitCenter[0] - ray.origin[0];
    const cy = n.hitCenter[1] - ray.origin[1];
    const cz = n.hitCenter[2] - ray.origin[2];
    const proj = cx*ray.dir[0] + cy*ray.dir[1] + cz*ray.dir[2];
    if (proj < 0) continue;
    const dSq = (cx*cx + cy*cy + cz*cz) - proj*proj;
    if (dSq <= n.hitRadius * n.hitRadius && proj < bestT) {
      bestT = proj;
      bestNode = n;
    }
  }
  if (bestNode) {
    openChallengeNode(bestNode);
    return true;
  }
  return false;
}

// Ray vs island/bridge ground planes: nearest walkable point tapped,
// or null for ocean/sky.
function pickGroundAt(clientX, clientY) {
  const ray = engine.screenToRay(clientX, clientY);
  if (!ray || ray.dir[1] >= -0.02) return null;
  let best = null;
  const consider = (t) => {
    if (!(t > 0)) return;
    const x = ray.origin[0] + ray.dir[0] * t;
    const z = ray.origin[2] + ray.dir[2] * t;
    if (!best || t < best.t) best = { x, z, t };
  };
  for (const isl of ISLAND_LAYOUT) {
    const t = (isl.center[1] - ray.origin[1]) / ray.dir[1];
    if (t > 0) {
      const x = ray.origin[0] + ray.dir[0] * t;
      const z = ray.origin[2] + ray.dir[2] * t;
      if (Math.hypot(x - isl.center[0], z - isl.center[2]) <= isl.radius) consider(t);
    }
  }
  for (const b of world.bridges) {
    const midY = (b.start[1] + b.end[1]) / 2;
    const t = (midY - ray.origin[1]) / ray.dir[1];
    if (t > 0) {
      const x = ray.origin[0] + ray.dir[0] * t;
      const z = ray.origin[2] + ray.dir[2] * t;
      const proj = projectOnBridge(x, z, b);
      if (proj.lateral <= b.width && proj.tRaw >= 0 && proj.tRaw <= 1) consider(t);
    }
  }
  return best;
}

function handleTap(clientX, clientY) {
  if (cam.targetDist > OVERVIEW_DIST) {
    const now = performance.now();
    if (now - overviewToastAt > 1800) {
      overviewToastAt = now;
      showToast('Overview — zoom in to move');
    }
    return;
  }
  if (pickNodeAt(clientX, clientY)) return; // crystal tap unchanged
  if (!player.onGround && player.vel[1] < -5) return; // falling: taps don't steer
  const ground = pickGroundAt(clientX, clientY);
  if (!ground) return; // ocean/sky
  const route = planRoute(
    { x: player.pos[0], z: player.pos[2] },
    { x: ground.x, z: ground.z },
    ISLAND_LAYOUT,
    world.bridges,
  );
  if (!route) return;
  tapMove = { waypoints: route.waypoints, index: 0, destination: route.destination };
  layoutPathMarkers(performance.now() * 0.001);
}

// Lay pooled dots along the remaining route + ring at destination.
function layoutPathMarkers(nowSec) {
  if (!tapMove) { hidePathMarkers(); return; }
  const pts = [{ x: player.pos[0], z: player.pos[2] },
    ...tapMove.waypoints.slice(tapMove.index)];
  let dotIdx = 0;
  let carry = 0.9; // first dot a little ahead of DukeBot
  for (let s = 0; s < pts.length - 1 && dotIdx < world.pathDots.length; s++) {
    const a = pts[s];
    const b = pts[s + 1];
    const segLen = Math.hypot(b.x - a.x, b.z - a.z);
    let d = carry;
    while (d < segLen && dotIdx < world.pathDots.length) {
      const t = d / segLen;
      const x = a.x + (b.x - a.x) * t;
      const z = a.z + (b.z - a.z) * t;
      const g = sampleGround(x, z);
      const dot = world.pathDots[dotIdx++];
      dot.visible = g.y !== null;
      if (g.y !== null) dot.pos = [x, g.y + 0.07, z];
      d += 1.7;
    }
    carry = d - segLen;
  }
  for (; dotIdx < world.pathDots.length; dotIdx++) world.pathDots[dotIdx].visible = false;
  const dest = tapMove.destination;
  const gd = sampleGround(dest.x, dest.z);
  world.destRing.visible = gd.y !== null;
  if (gd.y !== null) {
    const pulse = 1.05 + Math.sin(nowSec * 5) * 0.12;
    world.destRing.pos = [dest.x, gd.y + 0.08, dest.z];
    world.destRing.scale = [pulse, 1, pulse];
    world.destRing.rot = [0, nowSec * 1.4, 0];
  }
}

function orbitBy(dx, dy) {
  cam.yaw -= dx * 0.0065;
  cam.pitch = Math.max(0.18, Math.min(1.05, cam.pitch + dy * 0.0055));
}

function beginPinch() {
  const pts = [...cam.pointers.values()];
  cam.pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  cam.pinchStartTarget = cam.targetDist;
  cam.pinchMidX = (pts[0].x + pts[1].x) / 2;
  cam.pinchMidY = (pts[0].y + pts[1].y) / 2;
  cam.dragMoved = true; // a pinch is never a tap
}

canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') enableTouchUI();
  if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;
  e.preventDefault();
  canvas.setPointerCapture?.(e.pointerId);
  cam.pointers.set(e.pointerId, {
    x: e.clientX, y: e.clientY,
    startX: e.clientX, startY: e.clientY,
    type: e.pointerType,
  });
  cam.dragging = true;
  if (cam.pointers.size === 1) {
    cam.dragMoved = false;
    cam.lastX = e.clientX;
    cam.lastY = e.clientY;
  } else if (cam.pointers.size === 2) {
    beginPinch();
  }
});

canvas.addEventListener('pointermove', (e) => {
  const pt = cam.pointers.get(e.pointerId);
  if (!pt) return;
  e.preventDefault();
  pt.x = e.clientX;
  pt.y = e.clientY;

  if (cam.pointers.size >= 2) {
    const pts = [...cam.pointers.values()];
    const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    cam.targetDist = pinchTargetDistance(cam.pinchStartTarget, cam.pinchStartDist, dist, CAM_MIN_DIST, CAM_MAX_DIST);
    const midX = (pts[0].x + pts[1].x) / 2;
    const midY = (pts[0].y + pts[1].y) / 2;
    orbitBy(midX - cam.pinchMidX, midY - cam.pinchMidY);
    cam.pinchMidX = midX;
    cam.pinchMidY = midY;
    cam.dragMoved = true;
    return;
  }

  const dx = e.clientX - cam.lastX;
  const dy = e.clientY - cam.lastY;
  if (Math.hypot(e.clientX - pt.startX, e.clientY - pt.startY) > 10) cam.dragMoved = true;
  orbitBy(dx, dy);
  cam.lastX = e.clientX;
  cam.lastY = e.clientY;
});

function endCanvasPointer(e, { cancelled = false } = {}) {
  const pt = cam.pointers.get(e.pointerId);
  if (!pt) return;
  const wasPinching = cam.pointers.size >= 2;
  cam.pointers.delete(e.pointerId);
  if (cam.pointers.size === 1) {
    // One finger remains after a pinch: re-anchor so the camera doesn't jump,
    // and don't let the remaining finger's lift count as a tap.
    const remaining = [...cam.pointers.values()][0];
    cam.lastX = remaining.x;
    cam.lastY = remaining.y;
    remaining.startX = remaining.x;
    remaining.startY = remaining.y;
    cam.dragMoved = true;
  }
  if (cam.pointers.size === 0) {
    cam.dragging = false;
    if (!cancelled && !wasPinching && !cam.dragMoved && mode === 'play') {
      handleTap(e.clientX, e.clientY);
    }
  }
}
canvas.addEventListener('pointerup', (e) => endCanvasPointer(e));
canvas.addEventListener('pointercancel', (e) => endCanvasPointer(e, { cancelled: true }));

// ---------------- On-screen touch controls ----------------
function updateJoystickFromEvent(e) {
  const rect = touchJoystick.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const radius = rect.width / 2 - 8;
  const dx = e.clientX - cx;
  const dy = e.clientY - cy;
  const vec = joystickVector(dx, dy, radius);
  touchMove.x = vec.x;
  touchMove.y = vec.y;
  touchMove.magnitude = vec.magnitude;
  const nub = clampJoystickOffset(dx, dy, radius);
  touchJoystickNub.style.transform =
    `translate(calc(-50% + ${nub.x}px), calc(-50% + ${nub.y}px))`;
}

touchJoystick.addEventListener('pointerdown', (e) => {
  enableTouchUI();
  e.preventDefault();
  e.stopPropagation();
  if (touchPointerId !== null) return;
  touchPointerId = e.pointerId;
  touchJoystick.setPointerCapture?.(e.pointerId);
  touchJoystick.classList.add('active');
  updateJoystickFromEvent(e);
});
touchJoystick.addEventListener('pointermove', (e) => {
  if (e.pointerId !== touchPointerId) return;
  e.preventDefault();
  updateJoystickFromEvent(e);
});
function endJoystick(e) {
  if (e.pointerId !== touchPointerId) return;
  e.preventDefault();
  resetTouchMove();
}
touchJoystick.addEventListener('pointerup', endJoystick);
touchJoystick.addEventListener('pointercancel', endJoystick);

function bindTouchButton(btn, action) {
  btn.addEventListener('pointerdown', (e) => {
    enableTouchUI();
    e.preventDefault();
    e.stopPropagation();
    btn.setPointerCapture?.(e.pointerId);
    btn.classList.add('pressed');
    action();
  });
  const release = (e) => {
    e.preventDefault();
    btn.classList.remove('pressed');
  };
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointercancel', release);
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
}
bindTouchButton(touchJumpBtn, doJump);
bindTouchButton(touchDashBtn, doDash);
bindTouchButton(touchInteractBtn, () => {
  if (nearbyNode && mode === 'play') openChallengeNode(nearbyNode);
});

// Never leave movement/camera stuck if the browser steals the gesture,
// the tab hides, or the phone rotates mid-press.
function resetAllInput() {
  cancelTapMove();
  keys.clear();
  resetTouchMove();
  cam.pointers.clear();
  cam.dragging = false;
}
window.addEventListener('blur', resetAllInput);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) resetAllInput();
});
window.addEventListener('orientationchange', () => {
  resetAllInput();
  setTimeout(() => engine.resize(), 60);
  setTimeout(() => engine.resize(), 300);
});

canvas.addEventListener('wheel', (e) => {
  const boost = Math.max(1, cam.targetDist / CAM_PLAY_MAX_DIST);
  cam.targetDist = Math.max(CAM_MIN_DIST,
    Math.min(CAM_MAX_DIST, cam.targetDist + e.deltaY * 0.015 * boost));
}, { passive: true });

// Prevent context menu on right-drag
canvas.addEventListener('contextmenu', e => e.preventDefault());

// ---------------- Main Animation Loop ----------------
let lastTime = performance.now();
let steamTimer = 0;

function update(dt, nowSec) {
  syncTouchControls();
  // Smooth zoom & camera orbit keys
  cam.dist += (cam.targetDist - cam.dist) * Math.min(1, dt * 8);
  if (mode === 'play') {
    if (keys.has('q')) cam.yaw += 1.65 * dt;
    if (keys.has('e')) cam.yaw -= 1.65 * dt;
  }

  // Player movement
  if (mode === 'play') {
    let moveX = 0, moveZ = 0;
    const fwdX = -Math.sin(cam.yaw);
    const fwdZ = -Math.cos(cam.yaw);
    const rightX = Math.cos(cam.yaw);
    const rightZ = -Math.sin(cam.yaw);

    if (keys.has('w') || keys.has('arrowup')) { moveX += fwdX; moveZ += fwdZ; }
    if (keys.has('s') || keys.has('arrowdown')) { moveX -= fwdX; moveZ -= fwdZ; }
    if (keys.has('d') || keys.has('arrowright')) { moveX += rightX; moveZ += rightZ; }
    if (keys.has('a') || keys.has('arrowleft')) { moveX -= rightX; moveZ -= rightZ; }
    // Analog joystick: up on the stick (negative y) runs forward.
    if (touchMove.magnitude > 0) {
      moveX += fwdX * -touchMove.y + rightX * touchMove.x;
      moveZ += fwdZ * -touchMove.y + rightZ * touchMove.x;
    }

    // Tap-to-move: manual input always wins and cancels the route.
    if (tapMove) {
      if (Math.hypot(moveX, moveZ) > 0.01 || player.dashTimer > 0 || (!player.onGround && player.vel[1] < -5)) {
        cancelTapMove();
      } else {
        // Advance past reached waypoints.
        while (tapMove && tapMove.index < tapMove.waypoints.length) {
          const w = tapMove.waypoints[tapMove.index];
          const d = Math.hypot(w.x - player.pos[0], w.z - player.pos[2]);
          const isFinal = tapMove.index === tapMove.waypoints.length - 1;
          if (d < (isFinal ? 0.35 : 0.55)) tapMove.index++;
          else break;
        }
        if (!tapMove || tapMove.index >= tapMove.waypoints.length) {
          const dest = tapMove?.destination;
          cancelTapMove();
          if (dest) {
            const gd = sampleGround(dest.x, dest.z);
            if (gd.y !== null) {
              engine.spawnBurst([dest.x, gd.y + 0.4, dest.z], [0.45, 0.95, 1.0], 10, 2.6, 0.35);
            }
          }
        } else {
          const w = tapMove.waypoints[tapMove.index];
          const dx = w.x - player.pos[0];
          const dz = w.z - player.pos[2];
          const d = Math.hypot(dx, dz) || 1;
          // Safety net: never step onto non-ground, whatever the route says.
          const step = Math.min(d, 0.9);
          const ahead = sampleGround(
            player.pos[0] + (dx / d) * step,
            player.pos[2] + (dz / d) * step,
          );
          if (ahead.y === null) {
            cancelTapMove();
          } else {
            moveX = (dx / d) * 0.9;
            moveZ = (dz / d) * 0.9;
          }
        }
      }
    }

    const rawLen = Math.hypot(moveX, moveZ);
    const inputMagnitude = Math.min(1, rawLen);
    const len = rawLen;
    if (len > 0.01) {
      moveX /= len;
      moveZ /= len;
      const targetYaw = Math.atan2(moveX, moveZ);
      let diff = targetYaw - player.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.yaw += diff * Math.min(1, dt * 12);
    }

    if (player.dashCooldown > 0) player.dashCooldown -= dt;
    let speed = 9.5 * inputMagnitude;
    if (player.dashTimer > 0) {
      player.dashTimer -= dt;
      speed = 24;
      if (len < 0.01) { moveX = Math.sin(player.yaw); moveZ = Math.cos(player.yaw); }
      engine.spawnMote([player.pos[0], player.pos[1] + 0.9, player.pos[2]], [0, 0.5, 0], [0.22, 0.88, 0.98], 0.42, 0.32, 0);
    }

    player.vel[0] = moveX * speed;
    player.vel[2] = moveZ * speed;
    player.vel[1] -= 26 * dt;

    player.pos[0] += player.vel[0] * dt;
    player.pos[1] += player.vel[1] * dt;
    player.pos[2] += player.vel[2] * dt;

    const g = sampleGround(player.pos[0], player.pos[2]);
    if (g.y !== null && player.pos[1] <= g.y && player.vel[1] <= 0 && player.pos[1] > g.y - 2.2) {
      player.pos[1] = g.y;
      player.vel[1] = 0;
      player.onGround = true;
      if (g.islandId !== player.currentIsland) {
        player.currentIsland = g.islandId;
        updateHUD();
        showToast(`Entered ${activeDistricts[g.islandId].name}`);
      }
    } else if (g.y === null || player.pos[1] > g.y + 0.05) {
      player.onGround = false;
    }

    // Rescue from falling into JVM memory sea
    if (player.pos[1] < -11) {
      teleportToIsland(player.currentIsland);
    }

    // Find closest interactive monolith / boss portal
    nearbyNode = null;
    let closestD = 4.6;
    for (const n of world.nodes) {
      const d = Math.hypot(player.pos[0] - n.pos[0], player.pos[2] - n.pos[2]);
      if (d < closestD && Math.abs(player.pos[1] - n.pos[1]) < 4) {
        closestD = d;
        nearbyNode = n;
      }
    }

    if (nearbyNode) {
      interactPrompt.classList.remove('hidden');
      if (nearbyNode.kind === 'challenge') {
        const done = state.mastered.includes(nearbyNode.id);
        const weak = state.reviewQueue.includes(nearbyNode.id);
        interactText.textContent = `${nearbyNode.challenge.shortTitle} ${weak ? '(Needs Review)' : done ? '✓' : ''}`;
        interactSub.textContent = nearbyNode.challenge.typeLabel;
      } else {
        const cleared = state.bossesCleared.includes(nearbyNode.id);
        interactText.textContent = `BOSS: ${nearbyNode.boss.shortName} ${cleared ? '★' : ''}`;
        interactSub.textContent = '3-Stage Incident';
      }
    } else {
      interactPrompt.classList.add('hidden');
    }
    if (tapMove) layoutPathMarkers(nowSec);
  } else {
    interactPrompt.classList.add('hidden');
  }

  // Update DukeBot (coffee mug player avatar)
  const bob = Math.sin(nowSec * 3.2) * 0.14;
  const px = player.pos[0];
  const py = player.pos[1] + 0.92 + bob;
  const pz = player.pos[2];
  const pp = world.playerParts;
  pp.body.pos = [px, py, pz];
  pp.body.rot = [0, player.yaw, 0];
  pp.band.pos = [px, py - 0.08, pz];
  pp.band.rot = [0, player.yaw, 0];
  pp.coffee.pos = [px, py + 0.42, pz];
  pp.handle.pos = [px - Math.cos(player.yaw)*0.60, py, pz + Math.sin(player.yaw)*0.60];
  pp.handle.rot = [0, player.yaw, Math.PI / 2];
  pp.visor.pos = [px + Math.sin(player.yaw)*0.56, py + 0.12, pz + Math.cos(player.yaw)*0.56];
  pp.visor.rot = [0, player.yaw, 0];
  pp.halo.pos = [px, py - 0.56, pz];
  pp.halo.rot = [0, nowSec * 1.6, 0];
  const gUnder = sampleGround(px, pz);
  pp.shadow.visible = gUnder.y !== null;
  if (gUnder.y !== null) {
    pp.shadow.pos = [px, gUnder.y + 0.045, pz];
    const s = Math.max(0.45, 0.95 - (player.pos[1] - gUnder.y) * 0.1);
    pp.shadow.scale = [s, 1, s];
  }

  // Gentle coffee steam motes rising from mug!
  steamTimer += dt;
  if (steamTimer > 0.16) {
    steamTimer = 0;
    engine.spawnMote(
      [px + (Math.random()-0.5)*0.3, py + 0.55, pz + (Math.random()-0.5)*0.3],
      [(Math.random()-0.5)*0.4, 1.3 + Math.random()*0.6, (Math.random()-0.5)*0.4],
      [0.95, 0.92, 0.85], 0.24, 0.9, -0.2
    );
  }

  // Animate monolith crystals, boss cores, decorative props & background cubes
  for (const n of world.nodes) {
    const floatY = Math.sin(nowSec * 1.8 + n.phase) * 0.22;
    if (n.kind === 'challenge') {
      n.crystal.pos[1] = n.pos[1] + 2.25 + floatY;
      n.crystal.rot[1] = nowSec * 0.9 + n.phase;
      n.orbit.pos[1] = n.pos[1] + 2.25 + floatY;
      n.orbit.rot[1] = -nowSec * 1.3;
      const isNear = nearbyNode && nearbyNode.id === n.id;
      const ringScale = isNear ? 2.15 + Math.sin(nowSec * 6) * 0.12 : 1.85;
      n.ring.scale[0] = n.ring.scale[2] = ringScale;
    } else {
      n.crystal.pos[1] = n.pos[1] + 2.95 + floatY * 1.2;
      n.crystal.rot[1] = nowSec * 0.65;
      n.crystal.rot[0] = nowSec * 0.28;
      n.orbit.pos[1] = n.pos[1] + 2.95 + floatY * 1.2;
      n.orbit.rot[1] = nowSec * 1.1;
      n.orbit2.pos[1] = n.pos[1] + 2.95 + floatY * 1.2;
      n.orbit2.rot[2] = -nowSec * 0.85;
    }
  }

  for (const d of world.decoBlocks) {
    d.mesh.pos[1] = d.baseY + Math.sin(nowSec * d.speed + d.phase) * 1.1;
    d.mesh.rot[0] += dt * 0.25 * d.speed;
    d.mesh.rot[1] += dt * 0.35 * d.speed;
  }

  for (const p of world.animatedProps) {
    if (p.type === 'spinY') p.mesh.rot[1] += dt * p.speed;
    else if (p.type === 'spinAll') { p.mesh.rot[0] += dt * p.speed; p.mesh.rot[1] += dt * p.speed * 0.7; }
    else if (p.type === 'bob') p.mesh.pos[1] = p.baseY + Math.sin(nowSec * 1.6 + p.phase) * p.amp;
  }

  // Camera placement
  if (mode === 'title') {
    const a = nowSec * 0.18;
    engine.camTarget = [12, 2.5, -4];
    engine.camPos = [12 + Math.sin(a) * 32, 14 + Math.sin(a * 0.7) * 2.5, -4 + Math.cos(a) * 32];
  } else {
    cam.shake = Math.max(0, cam.shake - dt * 1.2);
    const shX = (Math.random() - 0.5) * cam.shake * 0.8;
    const shY = (Math.random() - 0.5) * cam.shake * 0.8;
    // Overview: past OVERVIEW_DIST the focus blends from DukeBot to the
    // world center so all five islands frame up; zooming back in
    // reverses it. Normal play range is untouched (blend = 0).
    const blendRaw = Math.max(0, Math.min(1, (cam.dist - OVERVIEW_DIST) / 55));
    const blend = blendRaw * blendRaw * (3 - 2 * blendRaw);
    engine.far = cam.dist > OVERVIEW_DIST ? 900 : 420;
    const focus = [
      player.pos[0] + (WORLD_CENTER[0] - player.pos[0]) * blend,
      player.pos[1] + (WORLD_CENTER[1] - player.pos[1]) * blend,
      player.pos[2] + (WORLD_CENTER[2] - player.pos[2]) * blend,
    ];
    const horiz = Math.cos(cam.pitch) * cam.dist;
    const desiredPos = [
      focus[0] + Math.sin(cam.yaw) * horiz + shX,
      focus[1] + 1.8 + Math.sin(cam.pitch) * cam.dist + shY,
      focus[2] + Math.cos(cam.yaw) * horiz,
    ];
    engine.camPos[0] += (desiredPos[0] - engine.camPos[0]) * Math.min(1, dt * 8);
    engine.camPos[1] += (desiredPos[1] - engine.camPos[1]) * Math.min(1, dt * 8);
    engine.camPos[2] += (desiredPos[2] - engine.camPos[2]) * Math.min(1, dt * 8);
    const target = [focus[0], focus[1] + 1.4 * (1 - blend), focus[2]];
    engine.camTarget[0] += (target[0] - engine.camTarget[0]) * Math.min(1, dt * 10);
    engine.camTarget[1] += (target[1] - engine.camTarget[1]) * Math.min(1, dt * 10);
    engine.camTarget[2] += (target[2] - engine.camTarget[2]) * Math.min(1, dt * 10);
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt, now * 0.001);
  engine.render(dt);
  requestAnimationFrame(frame);
}

// Initial paint
renderProfileSection();
applyTrackToWorld(state.track);
requestAnimationFrame(frame);
