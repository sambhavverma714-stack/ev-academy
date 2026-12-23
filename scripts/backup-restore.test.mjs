import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('backup-db.mjs refuses to run without BACKUP_PASSPHRASE', () => {
  const r = spawnSync(process.execPath, ['scripts/backup-db.mjs', '--out', '/tmp/should-not-exist.enc'], {
    cwd: root,
    env: { ...process.env, MONGODB_URI: 'mongodb://127.0.0.1:27017/test', BACKUP_PASSPHRASE: '' },
    encoding: 'utf8',
  });
  const out = `${r.stdout || ''}${r.stderr || ''}`;
  assert.notEqual(r.status, 0);
  assert.match(out, /BACKUP_PASSPHRASE/);
});

test('restore-db.mjs refuses to run without BACKUP_PASSPHRASE', () => {
  const r = spawnSync(process.execPath, ['scripts/restore-db.mjs', '--in', '/tmp/nope.enc'], {
    cwd: root,
    env: { ...process.env, MONGODB_URI: 'mongodb://127.0.0.1:27017/test', BACKUP_PASSPHRASE: '' },
    encoding: 'utf8',
  });
  const out = `${r.stdout || ''}${r.stderr || ''}`;
  assert.notEqual(r.status, 0);
  assert.match(out, /BACKUP_PASSPHRASE/);
});

test('backup encryption round trip (decryptBuffer)', async () => {
  // Re-implement the same format check by importing the module's decryptBuffer.
  const mod = await import('./backup-db.mjs');
  const pass = 'test-passphrase';
  // Build an encrypted payload using same format as script.
  const plain = Buffer.from(JSON.stringify({ hello: 'world', n: 1 }));
  // encrypt by calling internal? not exported. So test via CLI-compatible round trip using a fake encrypted buffer.
  // Instead verify decryptBuffer rejects bad input.
  assert.throws(() => mod.decryptBuffer(Buffer.from('nope'), pass), /too small|Not an EV Academy/);

  // Create a valid file by using the script's encrypt path indirectly: simulate with Node crypto same format.
  // Format: EVB1 + version(1) + salt(16) + iv(12) + tag(16) + ciphertext
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.scryptSync(pass, salt, 32);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();
  const buf = Buffer.concat([Buffer.from('EVB1'), Buffer.from([1]), salt, iv, tag, ciphertext]);
  const out = mod.decryptBuffer(buf, pass);
  assert.deepEqual(JSON.parse(out.toString('utf8')), { hello: 'world', n: 1 });

  // wrong passphrase fails
  assert.throws(() => mod.decryptBuffer(buf, 'wrong'), /|/);
});
