import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { supabaseHeaders, supabaseRest, supabaseUrl, useSupabase } from './supabaseClient.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MEDIA_FILE = path.join(__dirname, 'media.json');
export const UPLOADS_DIR = path.join(__dirname, '../public/uploads');
const BUCKET = 'media';

const MIME_EXT = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov'
};

const VALID_STORAGE_PATH = /^works\/[a-z0-9._-]+$/i;
let bucketReady = false;

function normalize(row) {
  return {
    id: row.id,
    type: row.type,
    kind: row.kind === 'video' ? 'video' : 'image',
    title: row.title || '',
    url: row.url,
    storage_path: row.storage_path || '',
    is_cover: Boolean(row.is_cover),
    at: row.at || new Date().toISOString()
  };
}

async function readLocalMedia() {
  try {
    const raw = JSON.parse(await fs.readFile(MEDIA_FILE, 'utf8'));
    return Array.isArray(raw) ? raw.map(normalize) : [];
  } catch {
    return [];
  }
}

async function writeLocalMedia(list) {
  await fs.writeFile(MEDIA_FILE, JSON.stringify(list, null, 2));
}

async function ensureBucket() {
  if (bucketReady) return;
  const check = await fetch(`${supabaseUrl()}/storage/v1/bucket/${BUCKET}`, {
    headers: supabaseHeaders({}, false)
  });
  if (check.ok) {
    bucketReady = true;
    return;
  }
  const create = await fetch(`${supabaseUrl()}/storage/v1/bucket`, {
    method: 'POST',
    headers: supabaseHeaders(),
    body: JSON.stringify({ id: BUCKET, name: BUCKET, public: true })
  });
  if (!create.ok && create.status !== 409) {
    const detail = await create.text().catch(() => '');
    throw new Error(`Could not initialize Supabase "${BUCKET}" storage bucket: ${detail}`);
  }
  bucketReady = true;
}

function resolveUploadUrl(rawUrl) {
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
  if (rawUrl.startsWith('/storage/v1')) return `${supabaseUrl()}${rawUrl}`;
  if (rawUrl.startsWith('/object/')) return `${supabaseUrl()}/storage/v1${rawUrl}`;
  return `${supabaseUrl()}/storage/v1/${rawUrl.replace(/^\/+/, '')}`;
}

export async function createSignedUpload({ filename = '', contentType = '' }) {
  const ct = String(contentType).toLowerCase().split(';')[0].trim();
  const extFromMime = MIME_EXT[ct];
  const rawExt = path.extname(String(filename)).toLowerCase().replace('.', '');
  const ext = extFromMime || (Object.values(MIME_EXT).includes(rawExt) ? rawExt : '');
  if (!ext || (!ct.startsWith('image/') && !ct.startsWith('video/'))) {
    throw new Error('Only image (JPG, PNG, WEBP, GIF) and video (MP4, WEBM, MOV) files are supported.');
  }

  const kind = ct.startsWith('video/') ? 'video' : 'image';
  const storagePath = `works/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;

  if (useSupabase()) {
    await ensureBucket();
    const res = await fetch(`${supabaseUrl()}/storage/v1/object/upload/sign/${BUCKET}/${storagePath}`, {
      method: 'POST',
      headers: supabaseHeaders(),
      body: JSON.stringify({ upsert: false })
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`Could not create upload URL (${res.status}): ${detail}`);
    }
    const data = await res.json();
    const uploadUrl = resolveUploadUrl(data.url || '');
    const publicUrl = `${supabaseUrl()}/storage/v1/object/public/${BUCKET}/${storagePath}`;
    return { mode: 'supabase', uploadUrl, publicUrl, storagePath, kind };
  }

  return {
    mode: 'local',
    uploadUrl: `/api/admin/media/local-upload?path=${encodeURIComponent(storagePath)}`,
    publicUrl: `/uploads/${storagePath}`,
    storagePath,
    kind
  };
}

export async function saveLocalUpload(storagePath, buffer) {
  if (!VALID_STORAGE_PATH.test(storagePath || '')) {
    throw new Error('Invalid upload path.');
  }
  const dest = path.join(UPLOADS_DIR, storagePath);
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.writeFile(dest, buffer);
}

export async function listMedia({ ignoreMissingTable = false } = {}) {
  if (useSupabase()) {
    try {
      const rows = await supabaseRest('media_items?select=*&order=at.desc');
      return rows.map(normalize);
    } catch (err) {
      if (ignoreMissingTable) {
        console.warn('Media table not ready yet:', err.message);
        return [];
      }
      throw err;
    }
  }
  const list = await readLocalMedia();
  return list.sort((a, b) => String(b.at).localeCompare(String(a.at)));
}

async function clearCoverForType(type) {
  if (useSupabase()) {
    await supabaseRest(`media_items?type=eq.${encodeURIComponent(type)}&is_cover=eq.true`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ is_cover: false })
    });
    return;
  }
  const list = await readLocalMedia();
  let changed = false;
  for (const item of list) {
    if (item.type === type && item.is_cover) {
      item.is_cover = false;
      changed = true;
    }
  }
  if (changed) await writeLocalMedia(list);
}

export async function addMedia({ type, kind, title, url, storagePath, isCover }) {
  const coverFlag = Boolean(isCover) && kind === 'image';
  if (coverFlag) await clearCoverForType(type);

  const entry = {
    id: crypto.randomUUID(),
    type,
    kind: kind === 'video' ? 'video' : 'image',
    title: String(title || '').trim().slice(0, 120),
    url: String(url || '').trim(),
    storage_path: String(storagePath || '').trim(),
    is_cover: coverFlag,
    at: new Date().toISOString()
  };

  if (useSupabase()) {
    const rows = await supabaseRest('media_items', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(entry)
    });
    return normalize(rows[0] || entry);
  }

  const list = await readLocalMedia();
  list.push(entry);
  await writeLocalMedia(list);
  return entry;
}

export async function setCoverMedia(id) {
  if (useSupabase()) {
    const found = await supabaseRest(`media_items?id=eq.${encodeURIComponent(id)}&select=*`);
    const target = found[0] ? normalize(found[0]) : null;
    if (!target || target.kind !== 'image') return null;
    await clearCoverForType(target.type);
    const updated = await supabaseRest(`media_items?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ is_cover: true })
    });
    return updated[0] ? normalize(updated[0]) : null;
  }

  const list = await readLocalMedia();
  const target = list.find((x) => x.id === id);
  if (!target || target.kind !== 'image') return null;
  for (const item of list) {
    if (item.type === target.type) item.is_cover = item.id === id;
  }
  await writeLocalMedia(list);
  return target;
}

async function deleteStoredAsset(storagePath) {
  if (!VALID_STORAGE_PATH.test(storagePath || '')) return;
  if (useSupabase()) {
    await fetch(`${supabaseUrl()}/storage/v1/object/${BUCKET}`, {
      method: 'DELETE',
      headers: supabaseHeaders(),
      body: JSON.stringify({ prefixes: [storagePath] })
    }).catch((err) => console.warn('Could not delete stored file:', err.message));
    return;
  }
  await fs.unlink(path.join(UPLOADS_DIR, storagePath)).catch(() => {});
}

export async function removeMedia(id) {
  let removed = null;
  if (useSupabase()) {
    const rows = await supabaseRest(`media_items?id=eq.${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Prefer: 'return=representation' }
    });
    removed = rows[0] ? normalize(rows[0]) : null;
  } else {
    const list = await readLocalMedia();
    removed = list.find((x) => x.id === id) || null;
    if (removed) {
      await writeLocalMedia(list.filter((x) => x.id !== id));
    }
  }
  if (!removed) return false;
  if (removed.storage_path) await deleteStoredAsset(removed.storage_path);
  return true;
}
