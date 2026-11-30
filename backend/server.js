import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { types, works } from './data/catalog.js';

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

const inquiriesFile = path.join(__dirname, 'data/inquiries.json');
app.post('/api/inquiries', async (req, res) => {
  const { name = '', phone = '', message = '' } = req.body || {};
  if (!name.trim() || !/^[+\d\s-]{7,16}$/.test(phone.trim())) {
    return res.status(400).json({ error: 'Name and a valid phone number are required.' });
  }
  const entry = { name: name.trim().slice(0, 80), phone: phone.trim(), message: message.trim().slice(0, 1000), at: new Date().toISOString() };
  console.log('New inquiry:', entry); // also visible in host logs
  try {
    let list = [];
    try { list = JSON.parse(await fs.readFile(inquiriesFile, 'utf8')); } catch {}
    list.push(entry);
    await fs.writeFile(inquiriesFile, JSON.stringify(list, null, 2));
  } catch (e) { console.error('Could not save inquiry', e.message); }
  res.status(201).json({ ok: true });
});

// --- Serve the built React app (single-host deploy) ---
const dist = path.join(__dirname, '../frontend/dist');
app.use(express.static(dist));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(dist, 'index.html'), (err) => err && next());
});

app.listen(PORT, () => console.log(`3M server running on port ${PORT}`));