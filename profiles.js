// Player profiles for JVM Odyssey — custom display names + per-profile saves.
//
// Storage layout (all localStorage, no accounts/passwords — this is
// personalization, not security):
//   jvm_odyssey_profiles_v1        -> { version, activeId, profiles: [{id, name, createdAt}] }
//   jvm_odyssey_save_<profileId>   -> that profile's full game state
//   jvm_odyssey_save_v2            -> LEGACY single save from before profiles.
//                                     Migrated into the first profile created,
//                                     then removed so it can't migrate twice.
//
// Every function takes a `storage` object with getItem/setItem/removeItem
// (window.localStorage in the game, a fake Map-backed stub in tests).

export const PROFILES_KEY = 'jvm_odyssey_profiles_v1';
export const LEGACY_SAVE_KEY = 'jvm_odyssey_save_v2';
export const MAX_NAME_LEN = 24;

export function profileSaveKey(profileId) {
  return `jvm_odyssey_save_${profileId}`;
}

export function defaultState() {
  return {
    track: 'beginner', // 'beginner' | 'fullstack' | 'pro'
    xp: 0,
    streak: 0,
    bestStreak: 0,
    mastered: [],      // challenge IDs
    bossesCleared: [], // boss IDs
    reviewQueue: [],   // missed challenge IDs
    victoryShown: { beginner: false, fullstack: false, pro: false },
    plan: null,        // personalized study plan from Skill Check
    lastEval: null,    // last diagnostic evaluation so pace can be switched anytime
  };
}

// Merge a parsed save over defaults so older/partial saves keep working.
export function normalizeState(parsed) {
  if (!parsed || typeof parsed !== 'object') return defaultState();
  const base = defaultState();
  const merged = { ...base, ...parsed };
  merged.victoryShown = { ...base.victoryShown, ...(parsed.victoryShown || {}) };
  for (const key of ['mastered', 'bossesCleared', 'reviewQueue']) {
    if (!Array.isArray(merged[key])) merged[key] = [];
  }
  if (typeof merged.xp !== 'number' || !Number.isFinite(merged.xp)) merged.xp = 0;
  if (typeof merged.streak !== 'number' || !Number.isFinite(merged.streak)) merged.streak = 0;
  if (typeof merged.bestStreak !== 'number' || !Number.isFinite(merged.bestStreak)) merged.bestStreak = 0;
  return merged;
}

// Free-text display name: any handle the player wants (e.g. "Hiro").
// Trims, collapses whitespace, strips control chars, caps length.
// Returns '' when nothing usable remains.
export function sanitizeName(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_NAME_LEN)
    .trim();
}

function newProfileId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().slice(0, 8);
  }
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

function emptyIndex() {
  return { version: 1, activeId: null, profiles: [] };
}

export function loadProfilesIndex(storage) {
  try {
    const raw = storage.getItem(PROFILES_KEY);
    if (!raw) return emptyIndex();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.profiles)) return emptyIndex();
    const profiles = parsed.profiles
      .filter(p => p && typeof p.id === 'string' && typeof p.name === 'string')
      .map(p => ({ id: p.id, name: sanitizeName(p.name) || 'Player', createdAt: p.createdAt || null }));
    const activeId = profiles.some(p => p.id === parsed.activeId)
      ? parsed.activeId
      : (profiles[0]?.id ?? null);
    return { version: 1, activeId, profiles };
  } catch {
    return emptyIndex();
  }
}

export function saveProfilesIndex(storage, index) {
  try {
    storage.setItem(PROFILES_KEY, JSON.stringify(index));
  } catch {}
}

export function getActiveProfile(index) {
  return index.profiles.find(p => p.id === index.activeId) || index.profiles[0] || null;
}

export function hasLegacySave(storage) {
  try {
    return storage.getItem(LEGACY_SAVE_KEY) !== null;
  } catch {
    return false;
  }
}

function readLegacyState(storage) {
  try {
    const raw = storage.getItem(LEGACY_SAVE_KEY);
    if (!raw) return null;
    return normalizeState(JSON.parse(raw));
  } catch {
    return null;
  }
}

// Create a profile and make it active.
// Migration rule: if this is the FIRST profile ever and a legacy
// single-save exists, that progress moves into this profile and the
// legacy key is removed (only after the profile save is written).
// Returns { index, profile, state, migrated } or null for an empty name.
export function createProfile(storage, rawName) {
  const name = sanitizeName(rawName);
  if (!name) return null;
  const index = loadProfilesIndex(storage);
  const profile = { id: newProfileId(), name, createdAt: new Date().toISOString() };

  let state = defaultState();
  let migrated = false;
  if (index.profiles.length === 0) {
    const legacy = readLegacyState(storage);
    if (legacy) {
      state = legacy;
      migrated = true;
    }
  }

  index.profiles.push(profile);
  index.activeId = profile.id;
  saveProfileState(storage, profile.id, state);
  saveProfilesIndex(storage, index);
  if (migrated) {
    try { storage.removeItem(LEGACY_SAVE_KEY); } catch {}
  }
  return { index, profile, state, migrated };
}

// Rename without touching progress. Returns updated index or null.
export function renameProfile(storage, profileId, rawName) {
  const name = sanitizeName(rawName);
  if (!name) return null;
  const index = loadProfilesIndex(storage);
  const profile = index.profiles.find(p => p.id === profileId);
  if (!profile) return null;
  profile.name = name;
  saveProfilesIndex(storage, index);
  return index;
}

export function setActiveProfile(storage, profileId) {
  const index = loadProfilesIndex(storage);
  if (!index.profiles.some(p => p.id === profileId)) return null;
  index.activeId = profileId;
  saveProfilesIndex(storage, index);
  return index;
}

// Delete a profile and its save. If it was active, the first remaining
// profile becomes active (or none). Returns updated index.
export function deleteProfile(storage, profileId) {
  const index = loadProfilesIndex(storage);
  index.profiles = index.profiles.filter(p => p.id !== profileId);
  if (index.activeId === profileId) {
    index.activeId = index.profiles[0]?.id ?? null;
  }
  try { storage.removeItem(profileSaveKey(profileId)); } catch {}
  saveProfilesIndex(storage, index);
  return index;
}

export function loadProfileState(storage, profileId) {
  try {
    const raw = storage.getItem(profileSaveKey(profileId));
    if (!raw) return defaultState();
    return normalizeState(JSON.parse(raw));
  } catch {
    return defaultState();
  }
}

export function saveProfileState(storage, profileId, state) {
  if (!profileId) return;
  try {
    storage.setItem(profileSaveKey(profileId), JSON.stringify(state));
  } catch {}
}

// ---------------- Export / Import ----------------
// Portable JSON so progress can move between localhost and the hosted
// copy (localStorage is per-address). Import always creates a NEW
// profile — it never overwrites an existing one.

export function serializeProfileExport(profile, state) {
  return JSON.stringify({
    app: 'jvm-odyssey',
    exportVersion: 1,
    name: profile?.name || 'Player',
    exportedAt: new Date().toISOString(),
    state: normalizeState(state),
  }, null, 2);
}

// Parse an exported file's text. Returns { name, state } or null.
export function parseProfileImport(text) {
  try {
    const parsed = JSON.parse(text);
    if (!parsed || parsed.app !== 'jvm-odyssey' || !parsed.state) return null;
    const name = sanitizeName(parsed.name) || 'Imported Player';
    return { name, state: normalizeState(parsed.state) };
  } catch {
    return null;
  }
}

// Import as a brand-new active profile. If the name is taken, a numeric
// suffix keeps both profiles distinguishable ("Hiro 2").
// Returns { index, profile, state } or null for a bad file.
export function importProfile(storage, text) {
  const parsed = parseProfileImport(text);
  if (!parsed) return null;
  const index = loadProfilesIndex(storage);
  let name = parsed.name;
  if (index.profiles.some(p => p.name.toLowerCase() === name.toLowerCase())) {
    let n = 2;
    while (index.profiles.some(p => p.name.toLowerCase() === `${name} ${n}`.toLowerCase())) n += 1;
    name = sanitizeName(`${name} ${n}`);
  }
  const profile = { id: newProfileId(), name, createdAt: new Date().toISOString() };
  index.profiles.push(profile);
  index.activeId = profile.id;
  saveProfileState(storage, profile.id, parsed.state);
  saveProfilesIndex(storage, index);
  return { index, profile, state: parsed.state };
}
