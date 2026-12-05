// Shared Open Graph helpers — used by the local dev server (server.mjs)
// and by the Vercel letter-page function (api/letter-page.mjs).
// Never put letter body text, voice URLs or any private content in OG tags:
// crawlers (WhatsApp / X / Telegram) fetch the page, so OG must only tease.

export const SITE_URL = 'https://almursil.com';
export const OG_IMAGE = 'https://almursil.com/og-cover.jpg';

export const GENERIC_OG = {
  title: 'مِرسال 3D — رسالة خاصة داخل ظرف ثلاثي الأبعاد',
  description:
    'وصلتك رسالة مختومة بانتظارك. افتح الظرف واقرأها الآن — مجانية، بدون حساب، بدون تحميل، ولا يراها أحد غيرك عبر رابطها.',
  url: `${SITE_URL}/`,
  image: OG_IMAGE,
};

export function escapeHtmlAttr(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildOgTags({ title, description, url, image = OG_IMAGE }) {
  const t = escapeHtmlAttr(title);
  const d = escapeHtmlAttr(description);
  const u = escapeHtmlAttr(url);
  const img = escapeHtmlAttr(image);
  return [
    `<meta property="og:title" content="${t}" />`,
    `<meta property="og:description" content="${d}" />`,
    `<meta property="og:url" content="${u}" />`,
    `<meta property="og:image" content="${img}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${t}" />`,
    `<meta name="twitter:description" content="${d}" />`,
    `<meta name="twitter:image" content="${img}" />`,
  ].join('\n    ');
}

// Remove any OG/Twitter meta tags already in the HTML so a per-letter
// injection never leaves duplicates behind.
export function stripOgTags(html) {
  return html.replace(
    /[ \t]*<meta[^>]*\b(?:property="og:[^"]*"|name="twitter:(?:card|title|description|image)")[^>]*\/?>[ \t]*\n?/gi,
    ''
  );
}

export function injectOgTags(html, tags) {
  const cleaned = stripOgTags(html);
  if (cleaned.includes('</head>')) {
    return cleaned.replace('</head>', `    ${tags}\n  </head>`);
  }
  return `${tags}\n${cleaned}`;
}

// Per-letter card: personal title, teasing description, zero private content.
// senderMode "anonymous" (or missing sender) -> "شخص يفكّر فيك".
export function buildLetterOgTags(letter, slug) {
  const recipient = (letter?.recipientName || '').trim() || 'شخص عزيز';
  const senderMode = letter?.privacy?.senderMode || letter?.senderMode || 'named';
  const senderName = (letter?.senderName || '').trim();
  const senderLabel =
    senderMode === 'anonymous' || !senderName ? 'شخص يفكّر فيك' : senderName;
  const title = `رسالة خاصة إلى ${recipient}`;
  const description =
    `وصلتك رسالة مختومة من ${senderLabel}. افتح الظرف واقرأها — ` +
    'مجانية، بدون حساب، بدون تحميل، ولا يراها أحد غيرك عبر رابطها.';
  const url = `${SITE_URL}/m/${encodeURIComponent(slug)}`;
  return buildOgTags({ title, description, url });
}
