# Backup and Recovery

## What exists
- `scripts/backup-db.mjs` — exports all MongoDB collections to encrypted, compressed backup.
- `scripts/restore-db.mjs` — decrypts/verifies and restores into a **different** database by default.
- `.github/workflows/db-backup.yml` — nightly + manual backup, uploads artifact (30 days), posts status to backend.
- Admin System page shows last backup status (`/admin/system`).

## Backup format / safety
- Requires `MONGODB_URI` and `BACKUP_PASSPHRASE` (env vars). Refuses to run without passphrase.
- Never prints URI or passphrase.
- Format: gzip(JSON dump) encrypted with AES-256-GCM. Key derived with scrypt from passphrase + random salt.
- Manifest sidecar includes collection counts, timestamp, checksum, encrypted size (no data).
- Backup contains sensitive data (password hashes, emails, etc.) — treat as secret.

## Run backup manually
```bash
cd "/Users/sambavverma4444/Desktop/ev/ev-training-school 2"
MONGODB_URI="mongodb+srv://..." BACKUP_PASSPHRASE="..." node scripts/backup-db.mjs --out backups/ev-academy-backup.enc
```

Output: `BACKUP_OK` + JSON summary (file, encryptedBytes, collections, totalDocuments, checksumSha256).

## Restore (safe drill / recovery)
Dry run (no writes):
```bash
MONGODB_URI="mongodb+srv://..." BACKUP_PASSPHRASE="..." node scripts/restore-db.mjs --in backups/ev-academy-backup.enc --target-db evacademy_restore_drill --dry-run
```

Restore into a NEW database (safe):
```bash
MONGODB_URI="mongodb+srv://..." BACKUP_PASSPHRASE="..." node scripts/restore-db.mjs --in backups/ev-academy-backup.enc --target-db evacademy_restore_drill
```

Overwrite production database (DANGEROUS; requires explicit flags):
```bash
MONGODB_URI="mongodb+srv://.../<prod-db>" BACKUP_PASSPHRASE="..." node scripts/restore-db.mjs --in backups/ev-academy-backup.enc --target-db <prod-db> --i-understand-this-overwrites-production --confirm-db <prod-db>
```

## Recovery procedure (fresh Atlas database)
1. Download the latest backup artifact from GitHub Actions (`Database backup` workflow) or your secure storage.
2. Create a new MongoDB Atlas database/user (or a new database name on the cluster).
3. Run restore into the new database name (not production):
   `MONGODB_URI="mongodb+srv://.../evacademy_recovered" BACKUP_PASSPHRASE="..." node scripts/restore-db.mjs --in <backup.enc> --target-db evacademy_recovered`
4. Verify counts: compare manifest counts and spot-check key collections (`users`, `courses`, `payments`, `certificates`).
5. Point Render `MONGODB_URI` to the recovered database.
6. Redeploy/restart backend on Render.
7. Verify: `GET /healthz`, `GET /api/status`, admin login, public pages, course list, certificate verify.
8. Record the drill date/result.

## Recovery drill (evidence)
- Automated tests: `node --test scripts/backup-restore.test.mjs` — PASS (3 tests): refuses without passphrase (backup+restore) and AES-256-GCM decrypt round trip.
- Live MongoDB backup/restore drill: **NOT executed in this environment** (no local mongod and no production credentials used). Run the dry-run/restore commands above against a staging/test MongoDB before launch.

## RPO / RTO (honest)
- **RPO (data loss window):** up to ~24 hours (nightly backup) plus any time since last successful backup. Manual workflow_dispatch can reduce this.
- **RTO (restore time):** manual; typically 30-90 minutes depending on DB size and operator availability.
- **Limitations:** GitHub artifact retention is 30 days and artifacts are visible to repo collaborators. Atlas M0 has no point-in-time recovery. Before real customer payments, move to a paid Atlas tier with continuous backup/PITR and store encrypted backups in controlled offsite storage (e.g. S3 with restricted IAM).
