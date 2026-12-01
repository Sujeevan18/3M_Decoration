const BASE = import.meta.env.VITE_API_URL || '';

export const assetUrl = (p) => (p?.startsWith('/') ? BASE + p : p);

async function req(path, options) {
  const res = await fetch(BASE + path, options);
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Request failed');
  return res.json();
}

function adminReq(path, password, options = {}) {
  return req(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'x-admin-password': password,
      ...options.headers
    }
  });
}

export const getConfig = () => req('/api/config');
export const getTypes = () => req('/api/types');
export const getWorks = () => req('/api/works');
export const sendInquiry = (data) =>
  req('/api/inquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });

export const getAdminInquiries = (password) => adminReq('/api/admin/inquiries', password);
export const updateInquiryStatus = (password, id, status) =>
  adminReq(`/api/admin/inquiries/${encodeURIComponent(id)}`, password, {
    method: 'PATCH',
    body: JSON.stringify({ status })
  });
export const deleteInquiry = (password, id) =>
  adminReq(`/api/admin/inquiries/${encodeURIComponent(id)}`, password, { method: 'DELETE' });
