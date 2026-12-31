// Client side of AI question rephrasing for the review queue.
//
// Idea: when a missed question comes back for review, showing the exact
// same wording lets the player pass by recognition ("the answer was B")
// instead of knowledge. So the client asks POST /api/rephrase (a
// Cloudflare Pages Function backed by Workers AI — see
// functions/api/rephrase.js) to rewrite the question: same concept, same
// correct answer, different surface wording and shuffled options.
//
// Safety rules — the original question is always the fallback:
//   * ANY failure (offline, no /api locally, quota spent, timeout,
//     malformed response) silently returns null and the game shows the
//     original. Rephrasing must never block or break review.
//   * The response is validated here AND on the server. For MCQ the
//     correct option's text must match the original correct option
//     exactly (after whitespace/case normalization) — the model may
//     reword the prompt/code/distractors, but it may not change what
//     the right answer IS.
//   * Only prompt/code/options/answer are ever taken from the response.
//     id, xp, explanation, lesson, hint etc. always come from the
//     original question object.
//
// Which formats get rephrased, and why:
//   * mcq  — YES, full constrained rewrite (prompt + code + options).
//   * fill — PROMPT ONLY. The code contains the ___ blank and the
//     accepted answers are exact strings; letting a model touch either
//     could silently break the question. Rewording just the prompt
//     still defeats pure recognition of the wording.
//   * bug  — NO. The answer is a line index (bugLine); any rewrite of
//     the code can shift lines and make the marked answer wrong.
//     Spot-the-bug questions return exactly as written.

export const REPHRASE_ENDPOINT = '/api/rephrase';
export const REPHRASE_TIMEOUT_MS = 8000;

const MAX_PROMPT_LEN = 600;
const MAX_CODE_LEN = 2400;
const MAX_OPTION_LEN = 320;

export function isRephraseable(step) {
  if (!step) return false;
  if (step.kind === 'mcq') {
    return Array.isArray(step.options) && step.options.length >= 2
      && Number.isInteger(step.answer)
      && step.answer >= 0 && step.answer < step.options.length;
  }
  if (step.kind === 'fill') return typeof step.prompt === 'string' && step.prompt.length > 0;
  return false; // 'bug' and anything unknown: never rephrase
}

// Only the fields the model needs — never the explanation (it would
// leak the reasoning and waste tokens) and never the player's data.
export function buildRephrasePayload(step) {
  if (step.kind === 'mcq') {
    return {
      kind: 'mcq',
      prompt: step.prompt || '',
      code: step.code || '',
      options: [...step.options],
      answer: step.answer,
    };
  }
  return { kind: 'fill', prompt: step.prompt || '', code: step.code || '' };
}

function normalizeText(s) {
  return String(s ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
}

function isSaneString(s, maxLen) {
  return typeof s === 'string' && s.trim().length > 0 && s.length <= maxLen;
}

// Validate a candidate rephrase against the original question.
// Returns a merged step (original fields + rephrased surface) or null.
export function validateRephrased(original, candidate) {
  if (!original || !candidate || typeof candidate !== 'object') return null;
  if (!isRephraseable(original)) return null;

  if (original.kind === 'fill') {
    if (!isSaneString(candidate.prompt, MAX_PROMPT_LEN)) return null;
    if (normalizeText(candidate.prompt) === normalizeText(original.prompt)) return null;
    // Prompt only — code, blank and accepted answers stay original.
    return { ...original, prompt: candidate.prompt.trim() };
  }

  // mcq
  if (!isSaneString(candidate.prompt, MAX_PROMPT_LEN)) return null;
  if (typeof candidate.code !== 'string' || candidate.code.length > MAX_CODE_LEN) return null;
  if (original.code && !candidate.code.trim()) return null;
  if (!Array.isArray(candidate.options)) return null;
  if (candidate.options.length !== original.options.length) return null;
  if (!candidate.options.every(o => isSaneString(o, MAX_OPTION_LEN))) return null;

  const normalizedOptions = candidate.options.map(normalizeText);
  if (new Set(normalizedOptions).size !== normalizedOptions.length) return null;

  if (!Number.isInteger(candidate.answer)) return null;
  if (candidate.answer < 0 || candidate.answer >= candidate.options.length) return null;

  // The correct answer must be the same answer, word for word.
  const originalCorrect = normalizeText(original.options[original.answer]);
  if (normalizedOptions[candidate.answer] !== originalCorrect) return null;
  // …and it must appear exactly once.
  if (normalizedOptions.filter(o => o === originalCorrect).length !== 1) return null;

  // Must actually be a rephrase, not an echo — otherwise don't claim it is.
  const samePrompt = normalizeText(candidate.prompt) === normalizeText(original.prompt);
  const sameOrder = normalizedOptions.every((o, i) => o === normalizeText(original.options[i]));
  const sameCode = normalizeText(candidate.code) === normalizeText(original.code || '');
  if (samePrompt && sameOrder && sameCode) return null;

  return {
    ...original,
    prompt: candidate.prompt.trim(),
    code: candidate.code,
    options: candidate.options.map(o => o.trim()),
    answer: candidate.answer,
  };
}

// Ask the server for a rephrased version. Resolves to a validated merged
// step, or null on any failure whatsoever. Never throws.
export async function fetchRephrased(step, {
  fetchImpl = (typeof fetch !== 'undefined' ? fetch : null),
  endpoint = REPHRASE_ENDPOINT,
  timeoutMs = REPHRASE_TIMEOUT_MS,
} = {}) {
  if (!fetchImpl || !isRephraseable(step)) return null;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildRephrasePayload(step)),
      signal: controller?.signal,
    });
    if (!res || !res.ok) return null;
    const data = await res.json();
    return validateRephrased(step, data?.question ?? data);
  } catch {
    return null; // offline / 404 locally / quota / timeout / bad JSON
  } finally {
    if (timer) clearTimeout(timer);
  }
}
