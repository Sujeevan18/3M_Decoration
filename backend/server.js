import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { works } from './data/catalog.js';
import { listCategories, addCategory, removeCategory } from './data/categoriesStore.js';
import { listInquiries, addInquiry, updateInquiryStatus, removeInquiry } from './data/inquiriesStore.js';
import { updateAdminPassword, verifyAdminPassword } from './data/settingsStore.js';
import {
  UPLOADS_DIR,
  addMedia,
  createSignedUpload,
  listMedia,
  removeMedia,
  saveLocalUpload,
  setCoverMedia
} from './data/mediaStore.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '50kb' }));
app.use('/images', express.static(path.join(__dirname, 'public/images'), { maxAge: '7d' }));
app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }));

// --- API ---
app.get('/api/config', (_req, res) => {
  const phone = process.env.PHONE || '+94763314353';
  const whatsappDigits = (process.env.WHATSAPP_NUMBER || phone).replace(/[^\d]/g, '');
  const whatsapp = process.env.WHATSAPP_URL || (whatsappDigits ? `https://wa.me/${whatsappDigits}` : '#');
  res.json({
    brand: '3M',
    phone,
    phoneDisplay: process.env.PHONE_DISPLAY || '076 331 4353',
    whatsapp,
    facebook: process.env.FACEBOOK_URL || '#',
    instagram: process.env.INSTAGRAM_URL || '#',
    tiktok: process.env.TIKTOK_URL || '#'
  });
});

app.get('/api/types', async (_req, res) => {
  const [categories, media] = await Promise.all([
    listCategories({ ignoreMissingTable: true }),
    listMedia({ ignoreMissingTable: true })
  ]);
  const coverByType = new Map();
  for (const item of media) {
    if (item.kind !== 'image') continue;
    if (item.is_cover || !coverByType.has(item.type)) {
      if (!coverByType.has(item.type) || item.is_cover) {
        coverByType.set(item.type, item.url);
      }
    }
  }
  res.json(categories.map((ty) => ({ ...ty, image: coverByType.get(ty.id) || ty.image })));
});

app.get('/api/works', async (req, res) => {
  const { type } = req.query;
  const [categories, media] = await Promise.all([
    listCategories({ ignoreMissingTable: true }),
    listMedia({ ignoreMissingTable: true })
  ]);
  const typeMap = new Map(categories.map((c) => [c.id, c]));
  const uploadedWorks = media.map((m) => ({
    id: m.id,
    type: m.type,
    kind: m.kind,
    image: m.url,
    url: m.url,
    title: m.title || typeMap.get(m.type)?.name || m.type
  }));
  const all = uploadedWorks.length > 0 ? uploadedWorks : works;
  res.json(type ? all.filter((w) => w.type === type) : all);
});

async function requireAdmin(req, res, next) {
  try {
    const { ok, configured } = await verifyAdminPassword(req.get('x-admin-password'));
    if (!configured) {
      return res.status(503).json({ error: 'ADMIN_PASSWORD is not configured on the server.' });
    }
    if (!ok) {
      return res.status(401).json({ error: 'Invalid admin password.' });
    }
    next();
  } catch (e) {
    res.status(500).json({ error: e.message || 'Authentication check failed.' });
  }
}

app.post('/api/inquiries', async (req, res) => {
  const { name = '', phone = '', message = '' } = req.body || {};
  if (!name.trim() || !/^[+\d\s-]{7,16}$/.test(phone.trim())) {
    return res.status(400).json({ error: 'Name and a valid phone number are required.' });
  }
  const entry = {
    name: name.trim().slice(0, 80),
    phone: phone.trim(),
    message: message.trim().slice(0, 1000)
  };
  console.log('New inquiry:', { ...entry, at: new Date().toISOString() });
  try {
    await addInquiry(entry);
  } catch (e) {
    console.error('Could not save inquiry', e.message);
  }
  res.status(201).json({ ok: true });
});

app.get('/api/admin/inquiries', requireAdmin, async (_req, res) => {
  try {
    res.json(await listInquiries());
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not load inquiries.' });
  }
});

app.patch('/api/admin/inquiries/:id', requireAdmin, async (req, res) => {
  const { status } = req.body || {};
  if (status !== 'pending' && status !== 'called') {
    return res.status(400).json({ error: 'Status must be pending or called.' });
  }
  try {
    const updated = await updateInquiryStatus(req.params.id, status);
    if (!updated) return res.status(404).json({ error: 'Inquiry not found.' });
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not update inquiry.' });
  }
});

app.delete('/api/admin/inquiries/:id', requireAdmin, async (req, res) => {
  try {
    const deleted = await removeInquiry(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Inquiry not found.' });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not delete inquiry.' });
  }
});

// --- Admin Media (Photos & Videos) ---
app.get('/api/admin/media', requireAdmin, async (_req, res) => {
  try {
    res.json(await listMedia());
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not load media.' });
  }
});

app.post('/api/admin/media/sign', requireAdmin, async (req, res) => {
  const { filename = '', contentType = '' } = req.body || {};
  try {
    res.json(await createSignedUpload({ filename, contentType }));
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not prepare upload.' });
  }
});

app.put(
  '/api/admin/media/local-upload',
  requireAdmin,
  express.raw({ limit: '50mb', type: ['image/*', 'video/*', 'application/octet-stream'] }),
  async (req, res) => {
    try {
      await saveLocalUpload(String(req.query.path || ''), req.body);
      res.json({ ok: true });
    } catch (e) {
      res.status(400).json({ error: e.message || 'Could not save uploaded file.' });
    }
  }
);

app.post('/api/admin/media', requireAdmin, async (req, res) => {
  const { type = '', kind = 'image', title = '', url = '', storagePath = '', isCover = false } = req.body || {};
  try {
    const categories = await listCategories({ ignoreMissingTable: true });
    if (!categories.some((c) => c.id === type)) {
      return res.status(400).json({ error: 'Please select a valid decoration category.' });
    }
    if (!url) {
      return res.status(400).json({ error: 'Media URL is required.' });
    }
    const saved = await addMedia({ type, kind, title, url, storagePath, isCover });
    res.status(201).json(saved);
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not save media item.' });
  }
});

// --- Admin Categories ---
app.get('/api/admin/categories', requireAdmin, async (_req, res) => {
  try {
    res.json(await listCategories());
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not load categories.' });
  }
});

app.post('/api/admin/categories', requireAdmin, async (req, res) => {
  const { nameEn = '', nameTa = '', nameSi = '', swatch = '', noteEn = '' } = req.body || {};
  try {
    const created = await addCategory({ nameEn, nameTa, nameSi, swatch, noteEn });
    res.status(201).json(created);
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not add category.' });
  }
});

app.delete('/api/admin/categories/:id', requireAdmin, async (req, res) => {
  try {
    const deleted = await removeCategory(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Category not found.' });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not delete category.' });
  }
});

app.patch('/api/admin/media/:id/cover', requireAdmin, async (req, res) => {
  try {
    const updated = await setCoverMedia(req.params.id);
    if (!updated) return res.status(404).json({ error: 'Image not found.' });
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not update cover photo.' });
  }
});

app.delete('/api/admin/media/:id', requireAdmin, async (req, res) => {
  try {
    const deleted = await removeMedia(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Media item not found.' });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not delete media item.' });
  }
});

// --- Admin Password Change ---
app.post('/api/admin/password', requireAdmin, async (req, res) => {
  const { currentPassword = '', newPassword = '' } = req.body || {};
  try {
    const check = await verifyAdminPassword(currentPassword);
    if (!check.ok) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }
    await updateAdminPassword(newPassword);
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Could not update admin password.' });
  }
});

// --- Serve the built React app (single-host deploy) ---
const dist = path.join(__dirname, '../frontend/dist');
app.use(express.static(dist));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(dist, 'index.html'), (err) => err && next());
});

app.listen(PORT, () => console.log(`3M server running on port ${PORT}`));