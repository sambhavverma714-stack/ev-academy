#!/usr/bin/env node
/**
 * Restore an encrypted EV Academy MongoDB backup.
 *
 * Safe by default:
 * - requires BACKUP_PASSPHRASE
 * - restores into a DIFFERENT database name by default (--target-db)
 * - refuses to overwrite the source/live database name unless --i-understand-this-overwrites-production
 *   AND --confirm-db <exact-db-name> are provided
 *
 * Usage:
 *   BACKUP_PASSPHRASE=... MONGODB_URI=".../evacademy" node scripts/restore-db.mjs --in backups/file.enc --target-db evacademy_restore_test --dry-run
 *   BACKUP_PASSPHRASE=... MONGODB_URI=".../evacademy" node scripts/restore-db.mjs --in backups/file.enc --target-db evacademy_restore_test
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);

function arg(name, fallback = null) {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return fallback;
  return process.argv[i + 1] ?? fallback;
}
function has(name) { return process.argv.includes(`--${name}`); }
function requireEnv(name) {
  const v = process.env[name];
  if (!v || !String(v).trim()) { console.error(`Missing required environment variable: ${name}`); process.exit(2); }
  return String(v);
}
function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }
function deriveKey(passphrase, salt) { return crypto.scryptSync(passphrase, salt, 32); }
function decryptBuffer(buf, passphrase) {
  if (buf.length < 4 + 1 + 16 + 12 + 16) throw new Error('Backup file is too small or corrupted.');
  const magic = buf.subarray(0, 4).toString('utf8');
  if (magic !== 'EVB1') throw new Error('Not an EV Academy backup file.');
  const version = buf[4];
  if (version !== 1) throw new Error(`Unsupported backup version: ${version}`);
  const salt = buf.subarray(5, 21);
  const iv = buf.subarray(21, 33);
  const tag = buf.subarray(33, 49);
  const ciphertext = buf.subarray(49);
  const key = deriveKey(passphrase, salt);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

async function loadMongoose() {
  const candidates = [path.resolve('backend/node_modules/mongoose'), path.resolve('node_modules/mongoose')];
  for (const c of candidates) { try { return require(c); } catch { /* next */ } }
  console.error('Could not find mongoose. Run from repo root after `cd backend && npm install`.'); process.exit(2);
}

function withDbName(uri, dbName) {
  // Replace the database name in a mongodb URI (the path segment before ?)
  const u = new URL(uri);
  u.pathname = '/' + encodeURIComponent(dbName);
  return u.toString();
}

async function main() {
  const passphrase = requireEnv('BACKUP_PASSPHRASE');
  const uri = requireEnv('MONGODB_URI');
  const input = arg('in');
  if (!input) { console.error('Missing --in <backup-file>'); process.exit(2); }
  const dryRun = has('dry-run');
  const targetDb = arg('target-db');
  const overwrite = has('i-understand-this-overwrites-production');
  const confirmDb = arg('confirm-db');

  const encrypted = fs.readFileSync(path.resolve(input));
  const plain = decryptBuffer(encrypted, passphrase);
  const checksum = sha256(plain);
  const dump = JSON.parse(zlib.gunzipSync(plain).toString('utf8'));
  if (!dump || dump.manifest?.format !== 'ev-academy-mongo-backup-v1' || typeof dump.collections !== 'object') {
    throw new Error('Backup content is invalid.');
  }
  // checksum is verified implicitly by GCM; we also report it
  const manifest = dump.manifest;

  const mongoose = await loadMongoose();
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  try {
    const sourceDbName = mongoose.connection.db.databaseName;
    let destDbName = targetDb;
    if (!destDbName) {
      destDbName = `${sourceDbName}_restore_${Date.now()}`;
      console.error(`No --target-db provided. Defaulting to safe target database: ${destDbName}`);
    }
    if (destDbName === sourceDbName) {
      if (!overwrite || confirmDb !== sourceDbName) {
        console.error('Refusing to overwrite the source database.');
        console.error('To overwrite intentionally you must pass BOTH:');
        console.error('  --i-understand-this-overwrites-production --confirm-db <exact-source-db-name>');
        process.exit(2);
      }
      console.error(`OVERWRITE CONFIRMED for database "${sourceDbName}".`);
    }

    const destDb = mongoose.connection.useDb(destDbName, { useCache: false }).db;
    const names = Object.keys(dump.collections).sort();
    const summary = { sourceDbName, targetDbName: destDbName, dryRun, checksumSha256: checksum, collections: {} };

    for (const name of names) {
      const docs = dump.collections[name];
      summary.collections[name] = { documents: Array.isArray(docs) ? docs.length : 0 };
      if (dryRun) continue;
      if (!Array.isArray(docs)) continue;
      const col = destDb.collection(name);
      // Idempotent upserts by _id when present; insert others.
      let upserted = 0; let inserted = 0;
      for (const doc of docs) {
        if (doc && doc._id !== undefined && doc._id !== null) {
          await col.replaceOne({ _id: doc._id }, doc, { upsert: true });
          upserted++;
        } else {
          await col.insertOne(doc);
          inserted++;
        }
      }
      summary.collections[name].upserted = upserted;
      summary.collections[name].inserted = inserted;
    }

    console.log('RESTORE_OK');
    console.log(JSON.stringify(summary, null, 2));
  } finally {
    await mongoose.disconnect();
  }
}

main().catch(err => { console.error('RESTORE_FAILED:', err.message); process.exit(1); });
