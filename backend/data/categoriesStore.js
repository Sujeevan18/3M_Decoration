import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { types as defaultTypes } from './catalog.js';
import { supabaseRest, useSupabase } from './supabaseClient.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CATEGORIES_FILE = path.join(__dirname, 'categories.json');
const VALID_SWATCHES = new Set(['single', 'multi', 'custom']);
let seededSupabase = false;

function normalize(row, fallbackOrder = 0) {
  const nameObj = typeof row.name === 'object' && row.name
    ? row.name
    : { en: String(row.name || row.id || ''), ta: String(row.name || row.id || ''), si: String(row.name || row.id || '') };
  return {
    id: row.id,
    swatch: VALID_SWATCHES.has(row.swatch) ? row.swatch : undefined,
    name: {
      en: nameObj.en || '',
      ta: nameObj.ta || nameObj.en || '',
      si: nameObj.si || nameObj.en || ''
    },
    ...(row.note ? { note: row.note } : {}),
    image: row.image || `/images/types/${row.id}.jpg`,
    sort_order: Number.isFinite(row.sort_order) ? row.sort_order : fallbackOrder
  };
}

function starterRows() {
  return defaultTypes.map((ty, idx) => ({
    id: ty.id,
    name: ty.name,
    swatch: ty.swatch || '',
    note: ty.note || null,
    image: ty.image,
    sort_order: idx
  }));
}

async function readLocalCategories() {
  try {
    const raw = JSON.parse(await fs.readFile(CATEGORIES_FILE, 'utf8'));
    return Array.isArray(raw) ? raw.map((r, i) => normalize(r, i)) : [];
  } catch (err) {
    if (err.code === 'ENOENT') {
      const seed = starterRows();
      await fs.writeFile(CATEGORIES_FILE, JSON.stringify(seed, null, 2));
      return seed.map((r, i) => normalize(r, i));
    }
    return [];
  }
}

async function writeLocalCategories(list) {
  await fs.writeFile(CATEGORIES_FILE, JSON.stringify(list, null, 2));
}

export async function listCategories({ ignoreMissingTable = false } = {}) {
  if (useSupabase()) {
    try {
      let rows = await supabaseRest('categories?select=*&order=sort_order.asc,at.asc');
      if (rows.length === 0 && !seededSupabase) {
        seededSupabase = true;
        rows = await supabaseRest('categories', {
          method: 'POST',
          headers: { Prefer: 'return=representation,resolution=ignore-duplicates' },
          body: JSON.stringify(starterRows())
        });
      }
      return rows.map((r, i) => normalize(r, i));
    } catch (err) {
      if (ignoreMissingTable) {
        console.warn('Categories table not ready yet:', err.message);
        return defaultTypes.map((r, i) => normalize(r, i));
      }
      throw err;
    }
  }
  const list = await readLocalCategories();
  return list.sort((a, b) => a.sort_order - b.sort_order);
}

function slugify(text) {
  const base = String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return base || `category-${crypto.randomUUID().slice(0, 6)}`;
}

export async function addCategory({ nameEn, nameTa = '', nameSi = '', swatch = '', noteEn = '' }) {
  const cleanEn = String(nameEn || '').trim().slice(0, 80);
  if (!cleanEn) throw new Error('Category name (English) is required.');

  const existing = await listCategories();
  const usedIds = new Set(existing.map((c) => c.id));
  let id = slugify(cleanEn);
  if (usedIds.has(id)) id = `${id}-${crypto.randomUUID().slice(0, 4)}`;

  const cleanTa = String(nameTa || '').trim().slice(0, 100) || cleanEn;
  const cleanSi = String(nameSi || '').trim().slice(0, 100) || cleanEn;
  const cleanNote = String(noteEn || '').trim().slice(0, 120);
  const maxOrder = existing.reduce((m, c) => Math.max(m, c.sort_order ?? 0), -1);

  const row = {
    id,
    name: { en: cleanEn, ta: cleanTa, si: cleanSi },
    swatch: VALID_SWATCHES.has(swatch) ? swatch : '',
    note: cleanNote ? { en: cleanNote, ta: cleanNote, si: cleanNote } : null,
    image: `/images/types/${id}.jpg`,
    sort_order: maxOrder + 1
  };

  if (useSupabase()) {
    const rows = await supabaseRest('categories', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(row)
    });
    return normalize(rows[0] || row, row.sort_order);
  }

  const list = await readLocalCategories();
  list.push(row);
  await writeLocalCategories(list);
  return normalize(row, row.sort_order);
}

export async function removeCategory(id) {
  if (useSupabase()) {
    const rows = await supabaseRest(`categories?id=eq.${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Prefer: 'return=representation' }
    });
    return rows.length > 0;
  }

  const list = await readLocalCategories();
  const next = list.filter((c) => c.id !== id);
  if (next.length === list.length) return false;
  await writeLocalCategories(next);
  return true;
}
