import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INQUIRIES_FILE = path.join(__dirname, 'inquiries.json');
const VALID_STATUSES = new Set(['pending', 'called']);

const supabaseUrl = () =>
  (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '').replace(/\/rest\/v1$/i, '');
const supabaseKey = () => (process.env.SUPABASE_SERVICE_KEY || '').trim();
const useSupabase = () => Boolean(supabaseUrl() && supabaseKey());

function normalize(entry) {
  return {
    id: entry.id || entry.at || crypto.randomUUID(),
    name: entry.name || '',
    phone: entry.phone || '',
    message: entry.message || '',
    status: VALID_STATUSES.has(entry.status) ? entry.status : 'pending',
    at: entry.at || new Date().toISOString()
  };
}

async function supabaseFetch(endpoint, options = {}) {
  const key = supabaseKey();
  const headers = {
    apikey: key,
    'Content-Type': 'application/json',
    ...options.headers
  };
  // Legacy service_role JWTs require Authorization: Bearer, while new sb_secret_ keys must NOT be sent as Bearer JWTs.
  if (!key.startsWith('sb_')) {
    headers.Authorization = `Bearer ${key}`;
  }
  const res = await fetch(`${supabaseUrl()}/rest/v1/${endpoint}`, { ...options, headers });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Supabase error (${res.status}): ${detail}`);
  }
  return res.status === 204 ? null : res.json();
}

async function readLocalFile() {
  try {
    const raw = JSON.parse(await fs.readFile(INQUIRIES_FILE, 'utf8'));
    return Array.isArray(raw) ? raw.map(normalize) : [];
  } catch {
    return [];
  }
}

async function writeLocalFile(list) {
  await fs.writeFile(INQUIRIES_FILE, JSON.stringify(list, null, 2));
}

export async function listInquiries() {
  if (useSupabase()) {
    const rows = await supabaseFetch('inquiries?select=*&order=at.desc');
    return rows.map(normalize);
  }
  const list = await readLocalFile();
  return list.sort((a, b) => String(b.at).localeCompare(String(a.at)));
}

export async function addInquiry({ name, phone, message }) {
  const entry = {
    id: crypto.randomUUID(),
    name,
    phone,
    message,
    status: 'pending',
    at: new Date().toISOString()
  };
  if (useSupabase()) {
    await supabaseFetch('inquiries', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify(entry)
    });
    return entry;
  }
  const list = await readLocalFile();
  list.push(entry);
  await writeLocalFile(list);
  return entry;
}

export async function updateInquiryStatus(id, status) {
  if (!VALID_STATUSES.has(status)) return null;
  if (useSupabase()) {
    const rows = await supabaseFetch(`inquiries?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ status })
    });
    return rows[0] ? normalize(rows[0]) : null;
  }
  const list = await readLocalFile();
  const target = list.find((item) => item.id === id);
  if (!target) return null;
  target.status = status;
  await writeLocalFile(list);
  return target;
}

export async function removeInquiry(id) {
  if (useSupabase()) {
    const rows = await supabaseFetch(`inquiries?id=eq.${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Prefer: 'return=representation' }
    });
    return rows.length > 0;
  }
  const list = await readLocalFile();
  const next = list.filter((item) => item.id !== id);
  if (next.length === list.length) return false;
  await writeLocalFile(next);
  return true;
}
