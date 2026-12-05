import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  getStorageMode,
  listLetters,
  getLetter,
  saveLetter,
  deleteLetter,
  consumeReadOnce,
  logReadEvent,
  fingerprintFor,
  clientIp,
  checkOpenRateLimit,
  isPreviewBot,
} from './db.mjs';

const IS_SERVERLESS = Boolean(
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NETLIFY
);
const UPLOADS_DIR = IS_SERVERLESS
  ? path.join(os.tmpdir(), 'mirsal-uploads')
  : path.resolve(process.cwd(), 'public', 'uploads');

const musicSearchCache = new Map();

const MOOD_SEARCH_TERMS = {
  secret: 'Ludovico Einaudi Nuvole Bianche',
  love: 'Yiruma River Flows in You',
  apology: 'Secret Garden Nocturne',
  family: 'Trio Joubran oud',
  siblings: 'Omar Khairat',
  friendship: 'Gustavo Santaolalla guitar',
  congrats: 'Max Richter Spring',
};

const FALLBACK_TRACKS = [
  {
    id: 'local-promises',
    title: 'Promises Piano Solo',
    artist: 'Studio Instrumental',
    previewUrl: '/audio/promises-piano.mp3',
    artworkUrl: '',
    durationSec: 180,
  },
  {
    id: 'local-evening',
    title: 'Evening Acoustic & Cello',
    artist: 'Studio Strings',
    previewUrl: '/audio/evening-guitar-cello.mp3',
    artworkUrl: '',
    durationSec: 160,
  },
  {
    id: 'local-nocturne',
    title: 'Nocturne Waltz Piano',
    artist: 'Classical Studio',
    previewUrl: '/audio/nocturne-waltz-piano.mp3',
    artworkUrl: '',
    durationSec: 175,
  },
];

function ensureDirs() {
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      try {
        const str = Buffer.concat(chunks).toString('utf-8');
        resolve(str ? JSON.parse(str) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export async function handleApiRequest(req, res) {
  const urlObj = new URL(req.url || '/', 'http://localhost');
  const pathname = urlObj.pathname;

  if (!pathname.startsWith('/api/')) return false;

  try {
    // GET /api/health — no secrets in the response, only the storage mode.
    if (req.method === 'GET' && pathname === '/api/health') {
      sendJson(res, 200, { ok: true, storage: getStorageMode() });
      return true;
    }

    // GET /api/music/search?q=...&mood=...
    if (req.method === 'GET' && pathname === '/api/music/search') {
      const mood = urlObj.searchParams.get('mood') || '';
      const rawQ = urlObj.searchParams.get('q') || '';
      const term = (rawQ.trim() || MOOD_SEARCH_TERMS[mood] || 'Ludovico Einaudi piano').slice(0, 80);
      const cacheKey = term.toLowerCase();

      if (musicSearchCache.has(cacheKey)) {
        sendJson(res, 200, { tracks: musicSearchCache.get(cacheKey), source: 'cache' });
        return true;
      }

      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 6500);
        const apiRes = await fetch(
          `https://itunes.apple.com/search?term=${encodeURIComponent(
            term
          )}&media=music&entity=song&limit=10`,
          { signal: controller.signal }
        );
        clearTimeout(timeout);

        if (apiRes.ok) {
          const data = await apiRes.json();
          const tracks = (data.results || [])
            .filter((item) => item && item.previewUrl)
            .map((item) => ({
              id: String(item.trackId),
              title: item.trackName || 'معزوفة موسيقية',
              artist: item.artistName || '',
              previewUrl: item.previewUrl,
              artworkUrl: item.artworkUrl100 || item.artworkUrl60 || '',
              durationSec: Math.round((item.trackTimeMillis || 30000) / 1000),
            }));

          if (tracks.length > 0) {
            if (musicSearchCache.size < 60) {
              musicSearchCache.set(cacheKey, tracks);
            }
            sendJson(res, 200, { tracks, source: 'itunes-api' });
            return true;
          }
        }
      } catch {}

      sendJson(res, 200, { tracks: FALLBACK_TRACKS, source: 'local-fallback' });
      return true;
    }

    // GET /api/letters
    if (req.method === 'GET' && pathname === '/api/letters') {
      sendJson(res, 200, { letters: await listLetters() });
      return true;
    }

    // POST /api/letters (save / update)
    if (req.method === 'POST' && pathname === '/api/letters') {
      const body = await readBody(req);
      const letter = body.letter;
      if (!letter || !letter.id) {
        sendJson(res, 400, { error: 'بيانات الرسالة غير مكتملة' });
        return true;
      }
      letter.updatedAt = new Date().toISOString();
      const existing = await getLetter(letter.id).catch(() => null);
      if (existing) {
        letter.replies = letter.replies?.length ? letter.replies : existing.replies || [];
        letter.views = typeof letter.views === 'number' ? letter.views : existing.views || 0;
        letter.telemetry = letter.telemetry || existing.telemetry || {
          readSeconds: 0,
          audioPlays: 0,
          identityRevealed: false,
        };
        letter.createdAt = existing.createdAt || letter.createdAt;
      } else {
        letter.createdAt = letter.createdAt || new Date().toISOString();
        letter.replies = letter.replies || [];
        letter.views = letter.views || 0;
        letter.status = letter.status || 'sealed';
        letter.telemetry = letter.telemetry || {
          readSeconds: 0,
          audioPlays: 0,
          identityRevealed: false,
        };
      }
      try {
        await saveLetter(letter);
      } catch (err) {
        if (err?.code === 'slug_conflict') {
          sendJson(res, 409, { error: 'هذا الرابط مستخدم من رسالة أخرى — اختر رابطاً مختلفاً' });
          return true;
        }
        throw err;
      }
      sendJson(res, 200, { letter });
      return true;
    }

    // DELETE /api/letters/:id
    if (req.method === 'DELETE' && pathname.startsWith('/api/letters/')) {
      const id = decodeURIComponent(pathname.replace('/api/letters/', ''));
      await deleteLetter(id);
      sendJson(res, 200, { ok: true });
      return true;
    }

    // GET /api/public/letters/:slug
    if (req.method === 'GET' && pathname.startsWith('/api/public/letters/')) {
      const slug = decodeURIComponent(pathname.replace('/api/public/letters/', ''));
      if (!checkOpenRateLimit(`open:${clientIp(req)}`)) {
        sendJson(res, 429, { error: 'محاولات كثيرة — أعد المحاولة بعد دقيقة' });
        return true;
      }
      const letter = await getLetter(slug);
      if (!letter) {
        sendJson(res, 404, { error: 'لم يتم العثور على هذه الرسالة' });
        return true;
      }
      // Views count only on a real recipient opening (track=1) — never
      // for preview bots, which must not consume or record anything.
      if (urlObj.searchParams.get('track') === '1' && !isPreviewBot(req.headers?.['user-agent'])) {
        letter.views = (letter.views || 0) + 1;
        await saveLetter(letter).catch(() => {});
      }
      sendJson(res, 200, { letter });
      return true;
    }

    // POST /api/public/telemetry/:slug (Sender Dopamine Analytics!)
    if (req.method === 'POST' && pathname.startsWith('/api/public/telemetry/')) {
      const slug = decodeURIComponent(pathname.replace('/api/public/telemetry/', ''));
      const body = await readBody(req);
      const letter = await getLetter(slug);
      if (!letter) {
        sendJson(res, 404, { error: 'الرسالة غير موجودة' });
        return true;
      }
      letter.telemetry = letter.telemetry || {
        readSeconds: 0,
        audioPlays: 0,
        identityRevealed: false,
      };
      if (body.event === 'opened') {
        if (letter.status === 'sealed') letter.status = 'opened';
        letter.telemetry.openedAt = letter.telemetry.openedAt || new Date().toISOString();
        // Anonymous read-event log (Supabase only; no IP/UA stored).
        await logReadEvent(slug, 'opened', fingerprintFor(req));
      } else if (body.event === 'read-tick') {
        letter.telemetry.readSeconds = (letter.telemetry.readSeconds || 0) + (Number(body.seconds) || 5);
      } else if (body.event === 'audio-play') {
        letter.telemetry.audioPlays = (letter.telemetry.audioPlays || 0) + 1;
      } else if (body.event === 'reveal-identity') {
        letter.telemetry.identityRevealed = true;
      } else if (body.event === 'expire-read-once') {
        // Atomic: only this call consumes the letter, and only while it
        // is still sealed. Page loads and preview bots never reach here —
        // this event fires from the recipient's actual seal-open click.
        const consumed = await consumeReadOnce(slug);
        if (consumed) {
          letter.status = 'expired-read-once';
          await logReadEvent(slug, 'read-once-consumed', fingerprintFor(req));
        } else {
          const fresh = await getLetter(slug);
          if (fresh) letter.status = fresh.status;
        }
        sendJson(res, 200, { telemetry: letter.telemetry, status: letter.status });
        return true;
      }
      await saveLetter(letter);
      sendJson(res, 200, { telemetry: letter.telemetry, status: letter.status });
      return true;
    }

    // POST /api/public/burn/:slug (Fireplace Permanent Burn!)
    if (req.method === 'POST' && pathname.startsWith('/api/public/burn/')) {
      const slug = decodeURIComponent(pathname.replace('/api/public/burn/', ''));
      const body = await readBody(req);
      const letter = await getLetter(slug);
      if (!letter) {
        sendJson(res, 404, { error: 'الرسالة غير موجودة' });
        return true;
      }
      letter.status = body.wasOpened ? 'burned-after-read' : 'burned-unread';
      letter.telemetry = letter.telemetry || {
        readSeconds: 0,
        audioPlays: 0,
        identityRevealed: false,
      };
      letter.telemetry.burnedAt = new Date().toISOString();
      // Permanently burn the secret text & voice note!
      letter.content.body = '';
      letter.audio.voiceUrl = undefined;
      await saveLetter(letter);
      sendJson(res, 200, { status: letter.status, burnedAt: letter.telemetry.burnedAt });
      return true;
    }

    // POST /api/public/reply/:slug
    if (req.method === 'POST' && pathname.startsWith('/api/public/reply/')) {
      const slug = decodeURIComponent(pathname.replace('/api/public/reply/', ''));
      const body = await readBody(req);
      const letter = await getLetter(slug);
      if (!letter) {
        sendJson(res, 404, { error: 'الرسالة غير موجودة' });
        return true;
      }
      const reply = {
        id: `rep-${Date.now()}`,
        senderName: body.senderName || letter.recipientName || 'المستلم',
        emoji: body.emoji || '❤️',
        text: body.text || '',
        createdAt: new Date().toISOString(),
      };
      letter.replies = letter.replies || [];
      letter.replies.unshift(reply);
      await saveLetter(letter);
      sendJson(res, 200, { reply });
      return true;
    }

    // POST /api/upload
    if (req.method === 'POST' && pathname === '/api/upload') {
      ensureDirs();
      const body = await readBody(req);
      const { filename, dataUrl } = body;
      if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
        sendJson(res, 400, { error: 'صيغة الملف غير صالحة' });
        return true;
      }
      const matches = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
      if (!matches) {
        sendJson(res, 400, { error: 'تعذر قراءة بيانات الملف' });
        return true;
      }
      const mime = matches[1];
      if (IS_SERVERLESS) {
        sendJson(res, 200, { url: dataUrl, mime });
        return true;
      }
      const buffer = Buffer.from(matches[2], 'base64');
      const extFromMime = mime.split('/')[1]?.split('+')[0]?.replace('mpeg', 'mp3') || 'bin';
      const safeBase = (filename || 'media')
        .replace(/\.[^/.]+$/, '')
        .replace(/[^a-zA-Z0-9_-]/g, '-')
        .slice(0, 32);
      const finalName = `${Date.now()}-${safeBase || 'upload'}.${extFromMime}`;
      fs.writeFileSync(path.join(UPLOADS_DIR, finalName), buffer);
      sendJson(res, 200, { url: `/uploads/${finalName}`, mime });
      return true;
    }

    sendJson(res, 404, { error: 'مسار غير معروف' });
    return true;
  } catch (err) {
    sendJson(res, 500, { error: err?.message || 'خطأ في الخادم' });
    return true;
  }
}

export function hadiyatiApiPlugin() {
  return {
    name: 'mirsal-api-plugin',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const handled = await handleApiRequest(req, res);
        if (!handled) next();
      });
    },
  };
}
