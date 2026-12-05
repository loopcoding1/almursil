// Mirsal storage adapter — one interface, two backends.
//
// BACKENDS
// - Supabase (Postgres + RLS): used ONLY when ALL THREE env vars are set:
//     SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, MIRSAL_ENCRYPTION_KEY
//   (base64, 32 bytes). Talks to PostgREST with plain fetch — no new npm
//   dependency. The service-role key NEVER leaves the server: it is only
//   ever sent in an Authorization header from this server-side module.
// - tmpdir JSON fallback: the previous storage. Used when the DB env vars
//   are absent, so the site keeps working and deploys never break.
//   A clear warning is logged once at startup in fallback mode.
//
// ENCRYPTION
// - The full letter JSON is encrypted with AES-256-GCM (node:crypto)
//   before it is stored. The database row holds only ciphertext +
//   encryption_meta {iv, auth_tag, alg, v} plus operational fields
//   (slug, status, unlock_at, read_once, is_anonymous). No plaintext
//   and no ciphertext is ever written to logs.
// - Letter bodies are decrypted ONLY inside the server API, after the
//   caller proved access (valid slug/token + time-lock + read-once checks).
//
// SECURITY RULES ENFORCED HERE
// - RLS is enabled on every table in supabase/migrations/001_mirsal.sql
//   with NO public policies (default deny). The browser never talks to
//   Supabase directly; all access goes through this server module with
//   the service-role key.
// - Read-once consumption is atomic: a single conditional UPDATE that
//   only succeeds while status='new'. It is triggered ONLY by the
//   recipient's actual seal-open click — never on page load, never for
//   preview bots.
// - Preview bots are detected by User-Agent (see isPreviewBot) and must
//   be served the generic share card only, without fetching/decrypting
//   the letter and without recording any read event.
// - Letter-open attempts are rate-limited in memory (30 / IP / minute).
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// ---------------------------------------------------------------------------
// Configuration / mode
// ---------------------------------------------------------------------------

const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const ENCRYPTION_KEY_B64 = process.env.MIRSAL_ENCRYPTION_KEY || '';

function parseEncryptionKey() {
  if (!ENCRYPTION_KEY_B64) return null;
  try {
    const key = Buffer.from(ENCRYPTION_KEY_B64, 'base64');
    return key.length === 32 ? key : null;
  } catch {
    return null;
  }
}

const ENCRYPTION_KEY = parseEncryptionKey();

export const DB_CONFIGURED = Boolean(
  SUPABASE_URL && SUPABASE_SERVICE_KEY && ENCRYPTION_KEY
);

export function getStorageMode() {
  return DB_CONFIGURED ? 'supabase' : 'tmpdir-fallback';
}

let warnedFallback = false;
export function logStorageModeOnce() {
  if (DB_CONFIGURED) {
    console.log('[mirsal-db] storage=supabase (encrypted)');
    return;
  }
  if (warnedFallback) return;
  warnedFallback = true;
  console.warn(
    '[mirsal-db] WARNING: Supabase env vars missing or invalid ' +
      '(need SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY + MIRSAL_ENCRYPTION_KEY ' +
      'base64 32 bytes) — using tmpdir JSON fallback. Letters will NOT survive ' +
      'redeploys. See supabase/README.md.'
  );
}

// ---------------------------------------------------------------------------
// Preview-bot detection (WhatsApp / Telegram / X / Facebook / LinkedIn / …)
// ---------------------------------------------------------------------------

const BOT_UA_PATTERN =
  /whatsapp|telegrambot|facebookexternalhit|twitterbot|linkedinbot|slackbot|discordbot|vkshare|pinterest|googlebot|bingbot|duckduckbot|baiduspider|yandexbot/i;

export function isPreviewBot(userAgent) {
  return BOT_UA_PATTERN.test(String(userAgent || ''));
}

// ---------------------------------------------------------------------------
// In-memory rate limiting for letter-open attempts
// ---------------------------------------------------------------------------

const OPEN_WINDOW_MS = 60_000;
const OPEN_MAX_PER_WINDOW = 30;
const openAttempts = new Map(); // key -> number[] (epoch ms)

export function checkOpenRateLimit(key) {
  const now = Date.now();
  const list = (openAttempts.get(key) || []).filter((t) => now - t < OPEN_WINDOW_MS);
  if (list.length >= OPEN_MAX_PER_WINDOW) {
    openAttempts.set(key, list);
    return false;
  }
  list.push(now);
  openAttempts.set(key, list);
  if (openAttempts.size > 5000) {
    // Prune stale keys so the map cannot grow unboundedly.
    for (const [k, v] of openAttempts) {
      if (v.length === 0 || now - v[v.length - 1] >= OPEN_WINDOW_MS) openAttempts.delete(k);
    }
  }
  return true;
}

// ---------------------------------------------------------------------------
// Encryption (AES-256-GCM) — server-side only
// ---------------------------------------------------------------------------

export function encryptLetter(letter) {
  if (!ENCRYPTION_KEY) throw new Error('encryption key not configured');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', ENCRYPTION_KEY, iv);
  const plaintext = Buffer.from(JSON.stringify(letter), 'utf-8');
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    ciphertext: ciphertext.toString('base64'),
    encryption_meta: {
      iv: iv.toString('base64'),
      auth_tag: authTag.toString('base64'),
      alg: 'aes-256-gcm',
      v: 1,
    },
  };
}

export function decryptRow(row) {
  if (!ENCRYPTION_KEY) throw new Error('encryption key not configured');
  const meta = row.encryption_meta || {};
  if (meta.alg !== 'aes-256-gcm') throw new Error('unsupported encryption algorithm');
  const iv = Buffer.from(meta.iv, 'base64');
  const authTag = Buffer.from(meta.auth_tag, 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', ENCRYPTION_KEY, iv);
  decipher.setAuthTag(authTag);
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(row.ciphertext, 'base64')),
    decipher.final(),
  ]);
  const letter = JSON.parse(plaintext.toString('utf-8'));
  // The row's operational status is authoritative for expiry: a letter
  // whose read-once was consumed reports as expired even though the
  // ciphertext still holds its pre-consumption status.
  if (row.status === 'expired' && letter.status === 'sealed') {
    letter.status = 'expired-read-once';
  }
  return letter;
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

// ---------------------------------------------------------------------------
// Letter <-> row mapping (Supabase `letters` table)
// ---------------------------------------------------------------------------

function mapLetterStatus(status) {
  switch (status) {
    case 'opened':
      return 'opened';
    case 'burned-unread':
    case 'burned-after-read':
      return 'consumed';
    case 'expired-read-once':
      return 'expired';
    default:
      return 'new';
  }
}

function letterToRow(letter, existingRow) {
  const { ciphertext, encryption_meta } = encryptLetter(letter);
  return {
    id: existingRow?.id || crypto.randomUUID(),
    letter_id: letter.id,
    slug: letter.slug,
    access_token_hash: hashToken(letter.slug),
    owner_id: null, // No accounts yet: letters are anonymous by design.
    ciphertext,
    encryption_meta,
    is_anonymous: letter.privacy?.senderMode === 'anonymous',
    unlock_at: letter.mechanics?.unlockAt || null,
    read_once: Boolean(letter.mechanics?.readOnce),
    status: mapLetterStatus(letter.status),
    expires_at: null,
  };
}

// ---------------------------------------------------------------------------
// Supabase REST client (PostgREST, service-role key, server-side only)
// ---------------------------------------------------------------------------

async function sbFetch(pathWithQuery, options = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1${pathWithQuery}`, {
    ...options,
    headers: {
      apikey: SUPABASE_SERVICE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`supabase ${res.status}: ${text.slice(0, 200)}`);
  }
  return res.json();
}

async function sbGetLetterRowBySlug(slug) {
  const rows = await sbFetch(`/letters?select=*&slug=eq.${encodeURIComponent(slug)}`);
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
}

async function sbGetLetterRowByLetterId(letterId) {
  const rows = await sbFetch(
    `/letters?select=*&letter_id=eq.${encodeURIComponent(letterId)}`
  );
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
}

// ---------------------------------------------------------------------------
// tmpdir JSON fallback store (previous behaviour, unchanged semantics)
// ---------------------------------------------------------------------------

const IS_SERVERLESS = Boolean(
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NETLIFY
);
const DATA_DIR = IS_SERVERLESS
  ? path.join(os.tmpdir(), 'mirsal-data')
  : path.resolve(process.cwd(), 'data');
const LETTERS_FILE = path.join(DATA_DIR, 'letters.json');

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(LETTERS_FILE)) {
    fs.writeFileSync(LETTERS_FILE, JSON.stringify([], null, 2), 'utf-8');
  }
}

function readTmpLetters() {
  ensureDataFile();
  try {
    return JSON.parse(fs.readFileSync(LETTERS_FILE, 'utf-8'));
  } catch {
    return [];
  }
}

function writeTmpLetters(list) {
  ensureDataFile();
  fs.writeFileSync(LETTERS_FILE, JSON.stringify(list, null, 2), 'utf-8');
}

function slugConflictError() {
  const err = new Error('slug already used by another letter');
  err.code = 'slug_conflict';
  return err;
}

function validateSlug(slug) {
  return typeof slug === 'string' && /^[a-z0-9][a-z0-9-_]{0,39}$/.test(slug);
}

// ---------------------------------------------------------------------------
// Public adapter — SAME interface whichever backend is active
// ---------------------------------------------------------------------------

export async function listLetters() {
  logStorageModeOnce();
  if (!DB_CONFIGURED) return readTmpLetters();
  const rows = await sbFetch('/letters?select=*&order=created_at.desc');
  const letters = [];
  for (const row of rows || []) {
    try {
      letters.push(decryptRow(row));
    } catch {
      // A row that cannot be decrypted (e.g. key rotated) is skipped,
      // never returned half-decrypted and never crashes the list.
    }
  }
  return letters;
}

export async function getLetter(slugOrId) {
  logStorageModeOnce();
  if (!DB_CONFIGURED) {
    const list = readTmpLetters();
    return list.find((x) => x.slug === slugOrId || x.id === slugOrId) || null;
  }
  let row = await sbGetLetterRowBySlug(slugOrId);
  if (!row) row = await sbGetLetterRowByLetterId(slugOrId);
  if (!row) return null;
  try {
    return decryptRow(row);
  } catch {
    return null;
  }
}

export async function saveLetter(letter) {
  logStorageModeOnce();
  if (!validateSlug(letter.slug)) {
    const err = new Error('invalid slug');
    err.code = 'invalid_slug';
    throw err;
  }
  if (!DB_CONFIGURED) {
    const list = readTmpLetters();
    const clash = list.find((x) => x.slug === letter.slug && x.id !== letter.id);
    if (clash) throw slugConflictError();
    const idx = list.findIndex((x) => x.id === letter.id || x.slug === letter.slug);
    if (idx >= 0) list[idx] = letter;
    else list.unshift(letter);
    writeTmpLetters(list);
    return letter;
  }
  const existing = await sbGetLetterRowByLetterId(letter.id);
  if (!existing) {
    // New letter: refuse a slug that already belongs to another letter.
    const slugOwner = await sbGetLetterRowBySlug(letter.slug);
    if (slugOwner) throw slugConflictError();
    const row = letterToRow(letter, null);
    const inserted = await sbFetch('/letters', {
      method: 'POST',
      body: JSON.stringify(row),
    });
    void inserted;
    return letter;
  }
  if (existing.slug !== letter.slug) {
    const slugOwner = await sbGetLetterRowBySlug(letter.slug);
    if (slugOwner && slugOwner.id !== existing.id) throw slugConflictError();
  }
  const row = letterToRow(letter, existing);
  await sbFetch(`/letters?id=eq.${encodeURIComponent(existing.id)}`, {
    method: 'PATCH',
    body: JSON.stringify(row),
  });
  return letter;
}

export async function deleteLetter(id) {
  logStorageModeOnce();
  if (!DB_CONFIGURED) {
    const next = readTmpLetters().filter((x) => x.id !== id && x.slug !== id);
    writeTmpLetters(next);
    return true;
  }
  const deleted = await sbFetch(`/letters?letter_id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (Array.isArray(deleted) && deleted.length > 0) return true;
  const bySlug = await sbFetch(`/letters?slug=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return Array.isArray(bySlug) && bySlug.length > 0;
}

// Atomic read-once consumption: succeeds ONLY while the letter is still
// new (sealed) and read_once. Call ONLY from the recipient's actual
// seal-open action — never on page load, never for preview bots.
// Returns true when this call consumed the letter, false otherwise.
export async function consumeReadOnce(slug) {
  logStorageModeOnce();
  if (!DB_CONFIGURED) {
    const list = readTmpLetters();
    const letter = list.find((x) => x.slug === slug || x.id === slug);
    if (!letter || !letter.mechanics?.readOnce || letter.status !== 'sealed') {
      return false;
    }
    letter.status = 'expired-read-once';
    writeTmpLetters(list);
    return true;
  }
  const updated = await sbFetch(
    `/letters?slug=eq.${encodeURIComponent(slug)}&read_once=eq.true&status=eq.new`,
    { method: 'PATCH', body: JSON.stringify({ status: 'expired' }) }
  );
  return Array.isArray(updated) && updated.length > 0;
}

// Best-effort read-event log (Supabase only; no-op in fallback mode).
// Stores only an anonymous fingerprint hash — never IP, UA or content.
export async function logReadEvent(letterSlug, eventType, fingerprintHash) {
  if (!DB_CONFIGURED) return;
  try {
    const row = await sbGetLetterRowBySlug(letterSlug);
    if (!row) return;
    await sbFetch('/read_events', {
      method: 'POST',
      body: JSON.stringify({
        letter_id: row.id,
        event_type: eventType,
        client_fingerprint_hash: fingerprintHash || null,
      }),
    });
  } catch {
    // Telemetry must never break the letter flow.
  }
}

// Anonymous fingerprint for telemetry dedup: sha256(ip + user-agent).
export function fingerprintFor(req) {
  const ip =
    String(req.headers?.['x-forwarded-for'] || '').split(',')[0].trim() ||
    req.socket?.remoteAddress ||
    'unknown';
  const ua = String(req.headers?.['user-agent'] || '');
  return crypto.createHash('sha256').update(`${ip}|${ua}`).digest('hex');
}

export function clientIp(req) {
  return (
    String(req.headers?.['x-forwarded-for'] || '').split(',')[0].trim() ||
    req.socket?.remoteAddress ||
    'unknown'
  );
}
