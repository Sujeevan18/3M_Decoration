const BASE = import.meta.env.VITE_API_URL || '';

export const assetUrl = (p) => (p?.startsWith('/') ? BASE + p : p);

async function req(path, options) {
  const res = await fetch(BASE + path, options);
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Request failed');
  return res.json();
}

export const getConfig = () => req('/api/config');
export const getTypes = () => req('/api/types');
export const getWorks = () => req('/api/works');
export const sendInquiry = (data) =>
  req('/api/inquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
