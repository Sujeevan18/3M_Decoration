import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { types, works } from './data/catalog.js';
import { listInquiries, addInquiry, updateInquiryStatus, removeInquiry } from './data/inquiriesStore.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '50kb' }));
app.use('/images', express.static(path.join(__dirname, 'public/images'), { maxAge: '7d' }));

// --- API ---
app.get('/api/config', (_req, res) => {
  res.json({
    brand: '3M',
    phone: process.env.PHONE || '+94763314353',
    phoneDisplay: process.env.PHONE_DISPLAY || '076 331 4353',
    facebook: process.env.FACEBOOK_URL || '#',
    instagram: process.env.INSTAGRAM_URL || '#',
    tiktok: process.env.TIKTOK_URL || '#'
  });
});
app.get('/api/types', (_req, res) => res.json(types));
app.get('/api/works', (req, res) => {
  const { type } = req.query;
  res.json(type ? works.filter((w) => w.type === type) : works);
});

function requireAdmin(req, res, next) {
  const configured = process.env.ADMIN_PASSWORD;
  if (!configured) {
    return res.status(503).json({ error: 'ADMIN_PASSWORD is not configured on the server.' });
  }
  const provided = String(req.get('x-admin-password') || '');
  const hashA = crypto.createHash('sha256').update(provided).digest();
  const hashB = crypto.createHash('sha256').update(configured).digest();
  if (!crypto.timingSafeEqual(hashA, hashB)) {
    return res.status(401).json({ error: 'Invalid admin password.' });
  }
  next();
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

// --- Serve the built React app (single-host deploy) ---
const dist = path.join(__dirname, '../frontend/dist');
app.use(express.static(dist));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(dist, 'index.html'), (err) => err && next());
});

app.listen(PORT, () => console.log(`3M server running on port ${PORT}`));