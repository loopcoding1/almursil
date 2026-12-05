// One-time migration: tmpdir letters.json -> Supabase (encrypted).
// RUN MANUALLY, never on deploy. Never deletes the source file.
//
// Usage (from the repo root, env vars exported):
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... MIRSAL_ENCRYPTION_KEY=... \
//     node scripts/migrate-tmpdir-to-supabase.mjs [path/to/letters.json]
//
// If no path is given it looks in ./data/letters.json, then in the
// OS tmpdir mirsal-data/letters.json (the Vercel serverless location).
// Env vars are read by server/db.mjs; if any is missing the script exits
// with a clear message and migrates nothing.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

const candidates = [];
if (process.argv[2]) candidates.push(path.resolve(process.argv[2]));
candidates.push(path.join(repoRoot, 'data', 'letters.json'));
candidates.push(path.join(os.tmpdir(), 'mirsal-data', 'letters.json'));

let sourceFile = null;
let letters = null;
for (const candidate of candidates) {
  try {
    if (fs.existsSync(candidate)) {
      const parsed = JSON.parse(fs.readFileSync(candidate, 'utf-8'));
      if (Array.isArray(parsed)) {
        sourceFile = candidate;
        letters = parsed;
        break;
      }
    }
  } catch (err) {
    console.warn(`[migrate] could not read ${candidate}: ${err.message}`);
  }
}

if (!letters) {
  console.error(
    '[migrate] no letters.json found in ./data/ or tmpdir mirsal-data/. Nothing to migrate.'
  );
  process.exit(1);
}

if (
  !process.env.SUPABASE_URL ||
  !process.env.SUPABASE_SERVICE_ROLE_KEY ||
  !process.env.MIRSAL_ENCRYPTION_KEY
) {
  console.error(
    '[migrate] missing env vars: set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and MIRSAL_ENCRYPTION_KEY first. See supabase/README.md.'
  );
  process.exit(1);
}

// Import AFTER the env check so db.mjs sees the same process.env.
const { saveLetter, getStorageMode } = await import('../server/db.mjs');

if (getStorageMode() !== 'supabase') {
  console.error(
    '[migrate] storage mode is not supabase — check the env vars (the encryption key must be base64, 32 bytes).'
  );
  process.exit(1);
}

console.log(`[migrate] source: ${sourceFile} (${letters.length} letters)`);
let inserted = 0;
let updated = 0;
let skipped = 0;
const { getLetter } = await import('../server/db.mjs');

for (const letter of letters) {
  try {
    if (!letter || !letter.id || !letter.slug) {
      skipped++;
      continue;
    }
    const existed = await getLetter(letter.slug);
    await saveLetter(letter);
    if (existed) updated++;
    else inserted++;
  } catch (err) {
    console.warn(`[migrate] skipped ${letter?.slug || letter?.id}: ${err.message}`);
    skipped++;
  }
}

console.log(`[migrate] done: inserted=${inserted} updated=${updated} skipped=${skipped}`);
console.log('[migrate] source file left untouched. Verify with: curl https://almursil.com/api/health');
