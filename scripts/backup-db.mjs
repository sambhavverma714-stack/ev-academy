#!/usr/bin/env node
/**
 * Encrypted MongoDB backup (all collections) as newline-delimited EJSON JSON.
 * Usage:
 *   MONGODB_URI="..." BACKUP_PASSPHRASE="..." node scripts/backup-db.mjs --out backups/backup.enc
 *   node scripts/backup-db.mjs --out backups/backup.enc   (reads env vars)
 *
 * Safety:
 * - refuses to run without BACKUP_PASSPHRASE
 * - never prints the URI or passphrase
 * - output is AES-256-GCM encrypted + gzip compressed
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

function requireEnv(name) {
  const v = process.env[name];
  if (!v || !String(v).trim()) {
    console.error(`Missing required environment variable: ${name}`);
    process.exit(2);
  }
  return String(v);
}

function deriveKey(passphrase, salt) {
  return crypto.scryptSync(passphrase, salt, 32);
}

function encryptBuffer(plain, passphrase) {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = deriveKey(passphrase, salt);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();
  // file format: MAGIC(4) + version(1) + salt(16) + iv(12) + tag(16) + ciphertext
  return Buffer.concat([Buffer.from('EVB1'), Buffer.from([1]), salt, iv, tag, ciphertext]);
}

export function decryptBuffer(buf, passphrase) {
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

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

async function loadMongoose() {
  const candidates = [
    path.resolve('backend/node_modules/mongoose'),
    path.resolve('node_modules/mongoose'),
  ];
  for (const c of candidates) {
    try { return require(c); } catch { /* try next */ }
  }
  console.error('Could not find mongoose. Run this from the repo root after `cd backend && npm install`.');
  process.exit(2);
}

async function main() {
  const uri = requireEnv('MONGODB_URI');
  const passphrase = requireEnv('BACKUP_PASSPHRASE');
  const out = arg('out', `backups/ev-academy-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.enc`);
  const outPath = path.resolve(out);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  const mongoose = await loadMongoose();
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });

  try {
    const db = mongoose.connection.db;
    const collections = (await db.listCollections().toArray())
      .map(c => c.name)
      .filter(n => n && !n.startsWith('system.'))
      .sort();

    const manifest = {
      format: 'ev-academy-mongo-backup-v1',
      createdAt: new Date().toISOString(),
      dbName: db.databaseName,
      collections: {},
      totalDocuments: 0,
    };

    const dump = { manifest, collections: {} };
    for (const name of collections) {
      const docs = await db.collection(name).find({}).toArray();
      dump.collections[name] = docs;
      manifest.collections[name] = docs.length;
      manifest.totalDocuments += docs.length;
    }

    const plain = zlib.gzipSync(Buffer.from(JSON.stringify(dump)));
    const checksum = sha256(plain);
    manifest.checksumSha256 = checksum;
    manifest.compressedBytes = plain.length;

    // Re-embed manifest with checksum
    dump.manifest = manifest;
    const plain2 = zlib.gzipSync(Buffer.from(JSON.stringify(dump)));
    const checksum2 = sha256(plain2);
    dump.manifest.checksumSha256 = checksum2;
    dump.manifest.compressedBytes = plain2.length;
    const finalPlain = zlib.gzipSync(Buffer.from(JSON.stringify(dump)));

    const encrypted = encryptBuffer(finalPlain, passphrase);
    fs.writeFileSync(outPath, encrypted);

    // Write a safe manifest sidecar (no data, no secrets)
    const sidecar = {
      ...dump.manifest,
      file: path.basename(outPath),
      encryptedBytes: encrypted.length,
      checksumSha256: sha256(finalPlain),
    };
    fs.writeFileSync(outPath + '.manifest.json', JSON.stringify(sidecar, null, 2));

    console.log('BACKUP_OK');
    console.log(JSON.stringify({
      file: outPath,
      encryptedBytes: encrypted.length,
      compressedBytes: finalPlain.length,
      collections: manifest.collections,
      totalDocuments: manifest.totalDocuments,
      checksumSha256: sidecar.checksumSha256,
      createdAt: manifest.createdAt,
    }, null, 2));
  } finally {
    await mongoose.disconnect();
  }
}

const isDirect = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirect) {
  main().catch(err => {
    console.error('BACKUP_FAILED:', err.message);
    process.exit(1);
  });
}
