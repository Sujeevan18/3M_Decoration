import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { supabaseRest, useSupabase } from './supabaseClient.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SETTINGS_FILE = path.join(__dirname, 'settings.json');
const PW_KEY = 'admin_password_hash';

let cachedHash = null;
let cacheExpiresAt = 0;

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyScrypt(password, stored) {
  const parts = String(stored || '').split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const expected = Buffer.from(parts[2], 'hex');
  const actual = crypto.scryptSync(password, parts[1], 64);
  return expected.length === actual.length && crypto.timingSafeEqual(actual, expected);
}

function verifyPlain(provided, configured) {
  const hashA = crypto.createHash('sha256').update(provided).digest();
  const hashB = crypto.createHash('sha256').update(configured).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

async function readLocalSettings() {
  try {
    return JSON.parse(await fs.readFile(SETTINGS_FILE, 'utf8')) || {};
  } catch {
    return {};
  }
}

async function getStoredPasswordHash() {
  const now = Date.now();
  if (now < cacheExpiresAt) return cachedHash;

  let found = null;
  if (useSupabase()) {
    try {
      const rows = await supabaseRest(`app_settings?key=eq.${PW_KEY}&select=value`);
      found = rows[0]?.value || null;
    } catch {
      // If app_settings table isn't created yet, fall back cleanly to env ADMIN_PASSWORD
      found = null;
    }
  } else {
    const local = await readLocalSettings();
    found = local[PW_KEY] || null;
  }

  cachedHash = found;
  cacheExpiresAt = now + 5000;
  return found;
}

export async function verifyAdminPassword(provided) {
  const candidate = String(provided || '');
  const storedHash = await getStoredPasswordHash();
  if (storedHash) {
    return { ok: Boolean(candidate) && verifyScrypt(candidate, storedHash), configured: true };
  }

  const envPassword = (process.env.ADMIN_PASSWORD || process.env.adminpassword || '').trim();
  if (!envPassword) {
    return { ok: false, configured: false };
  }
  return { ok: Boolean(candidate) && verifyPlain(candidate, envPassword), configured: true };
}

export async function updateAdminPassword(newPassword) {
  const pw = String(newPassword || '');
  if (pw.length < 6 || pw.length > 128) {
    throw new Error('New password must be between 6 and 128 characters.');
  }

  const nextHash = hashPassword(pw);

  if (useSupabase()) {
    try {
      await supabaseRest('app_settings?on_conflict=key', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({
          key: PW_KEY,
          value: nextHash,
          updated_at: new Date().toISOString()
        })
      });
    } catch (err) {
      if (String(err.message || '').includes('PGRST205')) {
        throw new Error('Please run the one-time "app_settings" SQL in Supabase SQL Editor before changing the password.');
      }
      throw err;
    }
  } else {
    const local = await readLocalSettings();
    local[PW_KEY] = nextHash;
    await fs.writeFile(SETTINGS_FILE, JSON.stringify(local, null, 2));
  }

  cachedHash = nextHash;
  cacheExpiresAt = Date.now() + 5000;
}
