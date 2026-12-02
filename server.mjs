import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { handleApiRequest } from './server/apiPlugin.mjs';

const PORT = process.env.PORT || 3000;
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const PUBLIC_DIR = path.resolve(process.cwd(), 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.webm': 'audio/webm',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
};

const server = http.createServer(async (req, res) => {
  const handled = await handleApiRequest(req, res);
  if (handled) return;

  const urlPath = new URL(req.url || '/', 'http://localhost').pathname;
  const safeRel = path.normalize(decodeURIComponent(urlPath)).replace(/^(\.\.(\/|\\|$))+/, '');

  const publicCandidate = path.join(PUBLIC_DIR, safeRel);
  if (urlPath.startsWith('/uploads/') && fs.existsSync(publicCandidate) && fs.statSync(publicCandidate).isFile()) {
    const ext = path.extname(publicCandidate).toLowerCase();
    res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
    fs.createReadStream(publicCandidate).pipe(res);
    return;
  }

  const distCandidate = path.join(DIST_DIR, safeRel);
  if (fs.existsSync(distCandidate) && fs.statSync(distCandidate).isFile()) {
    const ext = path.extname(distCandidate).toLowerCase();
    res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
    fs.createReadStream(distCandidate).pipe(res);
    return;
  }

  const indexFile = path.join(DIST_DIR, 'index.html');
  if (fs.existsSync(indexFile)) {
    let html = fs.readFileSync(indexFile, 'utf-8');
    if (urlPath.startsWith('/m/')) {
      const slug = urlPath.replace('/m/', '').split('/')[0];
      try {
        const letters = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'data', 'letters.json'), 'utf-8'));
        const letter = letters.find((x) => x.slug === slug || x.id === slug);
        if (letter) {
          const ogTitle = `💌 رسالة خاصة إلى ${letter.recipientName} من ${letter.senderName}`;
          const ogDesc = `افتح الظرف لقراءة الرسالة وسماع الصوت المرفق ✨`;
          html = html.replace(
            '</head>',
            `<meta property="og:title" content="${ogTitle}" /><meta property="og:description" content="${ogDesc}" /></head>`
          );
        }
      } catch {}
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(html);
    return;
  }

  res.statusCode = 404;
  res.end('Not found');
});

server.listen(PORT, () => {
  console.log(`Mirsal 3D Letters running on http://localhost:${PORT}`);
});
