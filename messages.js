// Personalized copy for JVM Odyssey — greetings, praise, boss taunts and
// weak-spot nudges, all addressed to the player's custom profile name
// (whatever handle they typed, e.g. "Hiro" — never a real name unless
// they chose it themselves).
//
// Every function returns PLAIN TEXT. Callers put it in textContent, or run
// it through escapeHtml() first if it must go into innerHTML — the name is
// free-text user input, so treat it as untrusted everywhere.

export function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Pick from a pool without repeating the same line twice in a row.
const lastPick = new Map();
function pick(poolKey, pool) {
  if (pool.length === 1) return pool[0];
  let idx = Math.floor(Math.random() * pool.length);
  if (idx === lastPick.get(poolKey)) idx = (idx + 1) % pool.length;
  lastPick.set(poolKey, idx);
  return pool[idx];
}

// ---- Title screen greeting ----
export function greeting(name, { isReturning = false, xp = 0 } = {}) {
  if (!name) return 'Pick a name to begin your odyssey.';
  if (!isReturning && xp === 0) {
    return pick('greet-new', [
      `Welcome to the archipelago, ${name}!`,
      `Good to meet you, ${name}. The JVM cores won't debug themselves.`,
      `${name}, your coffee is poured and the islands are waiting.`,
    ]);
  }
  return pick('greet-back', [
    `Welcome back, ${name}!`,
    `Back for more, ${name}? The crystals missed you.`,
    `${name} returns! The corrupted cores are nervous.`,
    `Good to see you again, ${name}.`,
  ]);
}

// ---- Weak-spot nudge (from diagnostic lastEval and/or review queue) ----
// areaLabel: e.g. "Collections & Streams"; reviewCount: missed questions queued.
export function weakSpotNudge(name, { areaLabel = null, reviewCount = 0 } = {}) {
  if (reviewCount > 0 && areaLabel) {
    return pick('nudge-both', [
      `${name}, your ${areaLabel} are rusty and ${reviewCount} review ${reviewCount === 1 ? 'question is' : 'questions are'} waiting — review run?`,
      `Heads up, ${name}: ${areaLabel} needs polish. ${reviewCount} in the review queue whenever you're ready.`,
    ]);
  }
  if (reviewCount > 0) {
    return pick('nudge-review', [
      `${name}, ${reviewCount} missed ${reviewCount === 1 ? 'question is' : 'questions are'} in your review queue — comeback time?`,
      `The review queue has ${reviewCount} waiting for you, ${name}. They'll be reworded, so no memorizing the answers.`,
    ]);
  }
  if (areaLabel) {
    return pick('nudge-area', [
      `Your ${areaLabel} are rusty, ${name} — a quick run there would pay off.`,
      `${name}, the Skill Check flagged ${areaLabel} as your best quick win.`,
    ]);
  }
  return null;
}

// ---- Correct / incorrect feedback ----
export function correctPraise(name, streak = 0) {
  if (streak >= 5) {
    return pick('praise-hot', [
      `🔥 ${streak} in a row, ${name}! Unstoppable.`,
      `✓ ${name} is on fire — ${streak} straight!`,
    ]);
  }
  if (streak >= 3) {
    return pick('praise-streak', [
      `✓ Nice work, ${name}! (${streak} in a row!)`,
      `✓ Spot on — that's ${streak} straight, ${name}!`,
      `✓ Clean catch! Streak: ${streak}. Keep it rolling, ${name}.`,
    ]);
  }
  return pick('praise', [
    `✓ Nice work, ${name}!`,
    '✓ Spot on!',
    `✓ You nailed it, ${name}!`,
    '✓ Clean catch!',
    `✓ Awesome job, ${name}!`,
    '✓ Exactly right.',
  ]);
}

export function incorrectEncouragement(name, { isBoss = false } = {}) {
  if (isBoss) {
    return pick('wrong-boss', [
      `💡 Almost, ${name}! Check the takeaway below and keep going.`,
      `💡 The core dodged that one, ${name} — read the takeaway and strike again.`,
    ]);
  }
  return pick('wrong', [
    `💡 Good try, ${name}! Saved to Review for an easy comeback.`,
    `💡 Not quite, ${name} — it's queued for review, reworded so you really learn it.`,
    `💡 Close one. Review queue has it, ${name} — you'll get it next time.`,
  ]);
}

// ---- Rank up ----
export function rankUp(name, rankTitle) {
  return pick('rankup', [
    `🎉 Rank up, ${name}! You're now a ${rankTitle}.`,
    `⭐ ${name} promoted: ${rankTitle}! The archipelago notices.`,
    `🏅 New rank unlocked, ${name} — ${rankTitle}. Keep climbing!`,
  ]);
}

// ---- Bosses ----
export function bossTaunt(name, bossShortName) {
  return pick('boss-taunt', [
    `⚠ ${bossShortName} stirs… think you can debug it, ${name}?`,
    `⚠ Production incident, ${name}: ${bossShortName} is corrupting this island.`,
    `⚠ ${name} vs ${bossShortName}. Three stages. No pressure.`,
  ]);
}

export function bossStageClear(name, stageIdx) {
  return pick('boss-stage', [
    `⚡ Awesome, ${name}! Stage ${stageIdx + 1} cleared.`,
    `⚡ Stage ${stageIdx + 1} down — ${bossShortNameSafe(stageIdx)} Keep pushing, ${name}!`,
  ]);
}

function bossShortNameSafe(stageIdx) {
  return stageIdx === 0 ? 'the core is cracking.' : 'one stage left!';
}

export function bossDefeated(name, bossShortName) {
  return pick('boss-win', [
    `🏆 Incident resolved — you crushed ${bossShortName}, ${name}!`,
    `🏆 ${bossShortName} debugged! Beautiful work, ${name}.`,
  ]);
}

// ---- Victory ----
export function victoryLine(name) {
  return pick('victory', [
    `All 5 corrupted JVM Cores defeated, ${name}. The archipelago is restored!`,
    `${name}, you shook off the rust like a pro — every core cleared!`,
  ]);
}

// ---- Start-of-session toast ----
export function startToast(name) {
  return pick('start', [
    `Click any glowing crystal or walk up & press F, ${name}!`,
    `The islands are yours, ${name} — WASD to move, F to inspect a crystal.`,
    `Go get 'em, ${name}. Golden ★ crystals are your plan focus.`,
  ]);
}
