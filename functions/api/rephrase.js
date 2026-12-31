// Cloudflare Pages Function: POST /api/rephrase
//
// Rewrites a missed review question with Workers AI so the player can't
// pass review by recognizing the wording. Same concept, same correct
// answer, different surface (prompt wording, variable names, scenario,
// shuffled option order).
//
// Requires a Workers AI binding named `AI` (see wrangler.toml / DEPLOY.md).
// Free tier: 10,000 Neurons/day; once spent, env.AI.run throws, we return
// 503, and the game silently falls back to the original question. On the
// Workers Free plan there is no overage billing — worst case is fallback,
// never a surprise bill.
//
// This file is intentionally self-contained (no imports) so it deploys
// as-is with the static site. Validation mirrors rephrase.js on the
// client; both sides check, neither trusts the model.
//
// Format policy (same as client):
//   mcq  -> full constrained rewrite; correct option text must survive
//           verbatim, model returns it as correctAnswerText and we match.
//   fill -> prompt reword only; code/blank/accepted answers untouched.
//   bug  -> rejected (answer is a line index; rewriting breaks it).

const MODEL = '@cf/meta/llama-3.1-8b-instruct-fp8-fast';
const MAX_BODY_BYTES = 16 * 1024;
const MAX_PROMPT_LEN = 600;
const MAX_CODE_LEN = 2400;
const MAX_OPTION_LEN = 320;

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

function normalizeText(s) {
  return String(s ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
}

function isSaneString(s, maxLen) {
  return typeof s === 'string' && s.trim().length > 0 && s.length <= maxLen;
}

// Whitelist + sanity-check the incoming question. Returns a clean
// question object or null. Anything unexpected is dropped, not trusted.
export function sanitizeIncomingQuestion(body) {
  if (!body || typeof body !== 'object') return null;
  if (body.kind === 'fill') {
    if (!isSaneString(body.prompt, MAX_PROMPT_LEN)) return null;
    if (typeof body.code !== 'string' || body.code.length > MAX_CODE_LEN) return null;
    return { kind: 'fill', prompt: body.prompt, code: body.code };
  }
  if (body.kind !== 'mcq') return null; // bug/unknown: not rephrased
  if (!isSaneString(body.prompt, MAX_PROMPT_LEN)) return null;
  if (typeof body.code !== 'string' || body.code.length > MAX_CODE_LEN) return null;
  if (!Array.isArray(body.options) || body.options.length < 2 || body.options.length > 6) return null;
  if (!body.options.every(o => isSaneString(o, MAX_OPTION_LEN))) return null;
  if (!Number.isInteger(body.answer) || body.answer < 0 || body.answer >= body.options.length) return null;
  return {
    kind: 'mcq',
    prompt: body.prompt,
    code: body.code,
    options: body.options.map(o => o.trim()),
    answer: body.answer,
  };
}

export function buildPrompt(question) {
  if (question.kind === 'fill') {
    return [
      {
        role: 'system',
        content: 'You rewrite quiz questions so a student cannot pass by recognizing the wording. '
          + 'Reply with ONLY a JSON object, no markdown, no commentary.',
      },
      {
        role: 'user',
        content: [
          'Reword the PROMPT of this fill-in-the-blank Java question.',
          'Rules:',
          '- Same concept, same difficulty, different wording.',
          '- Do NOT include the answer or a hint in the prompt.',
          '- The code (with its ___ blank) stays exactly as-is; do not return code.',
          '- Reply with exactly: {"prompt": "<reworded prompt>"}',
          '',
          `Original prompt: ${JSON.stringify(question.prompt)}`,
          `Code (context only):\n${question.code}`,
        ].join('\n'),
      },
    ];
  }
  const correctText = question.options[question.answer];
  return [
    {
      role: 'system',
      content: 'You rewrite quiz questions so a student cannot pass by recognizing the wording. '
        + 'Reply with ONLY a JSON object, no markdown, no commentary.',
    },
    {
      role: 'user',
      content: [
        'Rewrite this multiple-choice Java question.',
        'Rules:',
        '- Same concept and same difficulty; change the surface: reword the prompt, rename variables, change the scenario/names where safe.',
        '- Do NOT change any value, type, or detail that would change what the correct answer is.',
        `- The correct option must appear in your options EXACTLY as this text, character for character: ${JSON.stringify(correctText)}`,
        '- Keep the same number of options. Distractors may be lightly reworded but must stay clearly wrong.',
        '- Shuffle the option order.',
        '- Reply with exactly: {"prompt": "...", "code": "...", "options": ["...", "..."], "correctAnswerText": "..."}',
        '  where correctAnswerText is the exact correct option text above.',
        '',
        `Original prompt: ${JSON.stringify(question.prompt)}`,
        `Original code:\n${question.code || '(no code)'}`,
        `Original options: ${JSON.stringify(question.options)}`,
      ].join('\n'),
    },
  ];
}

// Pull a JSON object out of model output (tolerates code fences / chatter).
export function extractJson(text) {
  if (typeof text !== 'string') return null;
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

// Validate the model's rewrite against the original. Returns the clean
// rephrased question ({prompt, code, options, answer} or {prompt}) or null.
export function validateModelOutput(original, candidate) {
  if (!candidate || typeof candidate !== 'object') return null;

  if (original.kind === 'fill') {
    if (!isSaneString(candidate.prompt, MAX_PROMPT_LEN)) return null;
    if (normalizeText(candidate.prompt) === normalizeText(original.prompt)) return null;
    return { prompt: candidate.prompt.trim() };
  }

  if (!isSaneString(candidate.prompt, MAX_PROMPT_LEN)) return null;
  if (typeof candidate.code !== 'string' || candidate.code.length > MAX_CODE_LEN) return null;
  if (original.code && !candidate.code.trim()) return null;
  if (!Array.isArray(candidate.options)) return null;
  if (candidate.options.length !== original.options.length) return null;
  if (!candidate.options.every(o => isSaneString(o, MAX_OPTION_LEN))) return null;

  const options = candidate.options.map(o => o.trim());
  const normalized = options.map(normalizeText);
  if (new Set(normalized).size !== normalized.length) return null;

  // The model must hand back the correct answer text, and it must be the
  // original correct answer — this is the anchor that keeps the rewrite
  // honest. The answer index is derived from it, never trusted directly.
  const originalCorrect = normalizeText(original.options[original.answer]);
  if (normalizeText(candidate.correctAnswerText) !== originalCorrect) return null;
  const answer = normalized.indexOf(originalCorrect);
  if (answer < 0) return null;
  if (normalized.filter(o => o === originalCorrect).length !== 1) return null;

  const samePrompt = normalizeText(candidate.prompt) === normalizeText(original.prompt);
  const sameOrder = normalized.every((o, i) => o === normalizeText(original.options[i]));
  const sameCode = normalizeText(candidate.code) === normalizeText(original.code || '');
  if (samePrompt && sameOrder && sameCode) return null; // echo, not a rephrase

  return { prompt: candidate.prompt.trim(), code: candidate.code, options, answer };
}

export async function onRequestPost(context) {
  const { request, env } = context;

  // Same-origin guard: browsers send Origin on POST; if present it must
  // match the host serving the game. (Stops other sites spending quota.)
  const origin = request.headers.get('Origin');
  if (origin) {
    let originHost = null;
    try { originHost = new URL(origin).host; } catch { /* malformed */ }
    if (!originHost || originHost !== new URL(request.url).host) {
      return jsonResponse({ error: 'cross-origin not allowed' }, 403);
    }
  }

  const contentType = request.headers.get('Content-Type') || '';
  if (!contentType.includes('application/json')) {
    return jsonResponse({ error: 'expected application/json' }, 415);
  }
  const declaredLength = Number(request.headers.get('Content-Length') || 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return jsonResponse({ error: 'body too large' }, 413);
  }

  let raw;
  try {
    raw = await request.text();
  } catch {
    return jsonResponse({ error: 'unreadable body' }, 400);
  }
  if (raw.length > MAX_BODY_BYTES) {
    return jsonResponse({ error: 'body too large' }, 413);
  }

  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return jsonResponse({ error: 'invalid JSON' }, 400);
  }

  const question = sanitizeIncomingQuestion(body);
  if (!question) {
    return jsonResponse({ error: 'unsupported or invalid question' }, 422);
  }

  if (!env || !env.AI || typeof env.AI.run !== 'function') {
    return jsonResponse({ error: 'AI binding not configured' }, 503);
  }

  let result;
  try {
    result = await env.AI.run(MODEL, {
      messages: buildPrompt(question),
      temperature: 0.6,
      max_tokens: 700,
    });
  } catch {
    // Includes daily free-quota exhaustion — client falls back quietly.
    return jsonResponse({ error: 'AI unavailable' }, 503);
  }

  const candidate = extractJson(result?.response);
  const rephrased = validateModelOutput(question, candidate);
  if (!rephrased) {
    return jsonResponse({ error: 'rephrase failed validation' }, 422);
  }
  return jsonResponse({ question: rephrased });
}

// Anything that isn't POST gets a clean 405 (Pages routes other methods
// here because onRequestPost only claims POST).
export async function onRequest(context) {
  if (context.request.method === 'POST') return onRequestPost(context);
  return jsonResponse({ error: 'POST only' }, 405);
}
