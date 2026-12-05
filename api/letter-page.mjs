// Vercel function for /m/:slug — serves the SPA HTML with per-letter
// Open Graph tags injected, so WhatsApp / X / Telegram show a personal
// share card instead of a blank link. It never crashes and never leaks
// letter text: if anything fails it falls back to the generic card.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SITE_URL,
  GENERIC_OG,
  buildOgTags,
  buildLetterOgTags,
  injectOgTags,
} from '../server/ogTags.mjs';
import { isPreviewBot } from '../server/db.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function fetchText(url) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  const slug = String(req.query?.slug || '').split('/')[0].slice(0, 120);
  const letterUrl = `${SITE_URL}/m/${encodeURIComponent(slug)}`;

  // 1) Base HTML: prefer the built file next to the function, else fetch it.
  let html = null;
  try {
    const distIndex = path.join(__dirname, '..', 'dist', 'index.html');
    if (fs.existsSync(distIndex)) html = fs.readFileSync(distIndex, 'utf-8');
  } catch {}
  if (!html) html = await fetchText(`${SITE_URL}/`);

  // 2) Per-letter tags if the letter can be resolved (best effort only).
  // Preview bots never get a per-letter fetch: generic card only, so a
  // WhatsApp/Telegram preview can never leak text or consume a read-once.
  const isBot = isPreviewBot(req.headers?.['user-agent']);
  let tags = buildOgTags(GENERIC_OG);
  if (slug && !isBot) {
    const letterJson = await fetchText(`${SITE_URL}/api/public/letters/${encodeURIComponent(slug)}`);
    if (letterJson) {
      try {
        const data = JSON.parse(letterJson);
        if (data?.letter) tags = buildLetterOgTags(data.letter, slug);
      } catch {}
    }
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');

  if (html) {
    // Return the full SPA shell with the card injected — the browser then
    // boots the app and routes to /m/:slug client-side.
    res.statusCode = 200;
    res.end(injectOgTags(html, tags));
    return;
  }

  // 3) Last resort: tiny card page that immediately sends the visitor on.
  res.statusCode = 200;
  res.end(`<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${GENERIC_OG.title}</title>
<meta http-equiv="refresh" content="0; url=${letterUrl}" />
    ${tags}
</head>
<body>
<p>جارٍ فتح رسالتك… <a href="${letterUrl}">اضغط هنا إن لم تُفتح تلقائياً</a></p>
<script>window.location.replace(${JSON.stringify(letterUrl)});</script>
</body>
</html>`);
}
