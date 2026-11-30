# 3M Light Decoration Website

React (Vite) frontend + Node.js (Express) backend. Languages: English, Tamil, Sinhala.

## Run locally
```bash
npm run install:all
cp backend/.env.example backend/.env     # then edit phone + social links
npm run dev:api     # terminal 1 -> http://localhost:5000
npm run dev:web     # terminal 2 -> http://localhost:5173
```

## Your photos
Put images in `backend/public/images/types/` and `backend/public/images/works/`
using the file names in `backend/data/catalog.js` (add or remove items there freely).
Missing photos show a glowing placeholder.

## Edit text / translations
`frontend/src/i18n.jsx` (page text) and `backend/data/catalog.js` (decoration names).

## Deploy (one server serves site + API)
Works on Render, Railway, Fly.io, a VPS, etc.
- Build command: `npm run build`
- Start command: `npm start`
- Environment variables: the ones in `backend/.env.example`

Inquiries are logged and saved to `backend/data/inquiries.json`
(many free hosts wipe files on restart, so also check the host logs).
