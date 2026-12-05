# Mirsal — Supabase database (setup guide)

The code is ready for Supabase, but the live connection is **not** set up
yet: the saved Supabase Management API token expired (401), so no project
was created from here. Follow these steps once, in order. No step writes
any secret into the repo — keys live only in Vercel env vars.

## 1. Create the Supabase project (dashboard, ~2 min)

1. Open https://supabase.com/dashboard and sign in.
2. **New project** → name `mirsal`, pick a region close to your users
   (e.g. EU West), set a strong **database password** and save it somewhere
   safe (password manager — you will need it only for direct DB access).
3. Wait until the project is ready, then open **Project Settings → API**:
   - Copy the **Project URL** → this is `SUPABASE_URL`
     (looks like `https://<ref>.supabase.co`).
   - Copy the **service_role key** (under "Project API keys", eye icon) →
     this is `SUPABASE_SERVICE_ROLE_KEY`. **Secret:** it bypasses all
     database rules — never paste it in the frontend, in chat, or in git.
   - The **anon key** is NOT needed by the app in this version
     (`SUPABASE_ANON_KEY` is unused — the browser never talks to Supabase).

## 2. Create the tables (dashboard, ~1 min)

1. In the same project, open **SQL Editor → New query**.
2. Paste the whole file `supabase/migrations/001_mirsal.sql` and press **Run**.
3. Check **Table Editor**: you should see `letters`, `audio_attachments`,
   `read_events`, `access_grants`, each with **RLS enabled** and no policies
   (that is intentional — default deny; only the server's service-role key
   can read/write).

## 3. Generate the encryption key (terminal, 10 s)

The letter bodies are encrypted with AES-256-GCM. Generate a random
32-byte key and keep it somewhere safe (losing it = existing letters can
never be decrypted again):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

The output is `MIRSAL_ENCRYPTION_KEY`. Never commit it, never share it.

## 4. Set the Vercel env vars (dashboard, ~2 min)

Vercel project `almursil` → **Settings → Environment Variables**,
add for **Production** (and Preview if you test there):

| Name | Value |
| --- | --- |
| `SUPABASE_URL` | Project URL from step 1 |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key from step 1 |
| `MIRSAL_ENCRYPTION_KEY` | base64 key from step 3 |

Then **redeploy** (Deployments → ⋯ → Redeploy) so the new vars take effect.

## 5. Migrate the existing letters (terminal, run once)

The live site currently stores letters in a temporary Vercel file
(`tmpdir`), which is lost on redeploy. This script reads that file
(if it still exists on the machine you run it from — for the Vercel
tmpdir copy, export it first) and upserts every letter into Supabase,
encrypted. It never deletes the source file.

```bash
# From the repo root, with the three env vars exported in your shell:
export SUPABASE_URL="https://<ref>.supabase.co"
export SUPABASE_SERVICE_ROLE_KEY="<service-role key>"
export MIRSAL_ENCRYPTION_KEY="<base64 key>"
node scripts/migrate-tmpdir-to-supabase.mjs
```

It prints `inserted / updated / skipped` counts. If a letter's slug
already exists in Supabase, it is updated (upsert by slug).

## 6. Verify the live connection

```bash
curl -s https://almursil.com/api/health
# expect: {"ok":true,"storage":"supabase"}
```

Before the env vars are set the same endpoint answers
`{"ok":true,"storage":"tmpdir-fallback"}` and the site keeps working
exactly as before — the database is opt-in, never a breaking change.

## Backups

Supabase free tier keeps daily backups for 7 days (Project Settings →
Database → Backups). For anything important, also export the letters
table from Table Editor → Export regularly. The encryption key is NOT
backed up by Supabase — keep your copy safe.
