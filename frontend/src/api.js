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

export const getAdminMedia = (password) => adminReq('/api/admin/media', password);
export const setAdminMediaCover = (password, id) =>
  adminReq(`/api/admin/media/${encodeURIComponent(id)}/cover`, password, { method: 'PATCH' });
export const deleteAdminMedia = (password, id) =>
  adminReq(`/api/admin/media/${encodeURIComponent(id)}`, password, { method: 'DELETE' });

export const getAdminCategories = (password) => adminReq('/api/admin/categories', password);
export const createAdminCategory = (password, payload) =>
  adminReq('/api/admin/categories', password, { method: 'POST', body: JSON.stringify(payload) });
export const deleteAdminCategory = (password, id) =>
  adminReq(`/api/admin/categories/${encodeURIComponent(id)}`, password, { method: 'DELETE' });

export const changeAdminPassword = (password, payload) =>
  adminReq('/api/admin/password', password, { method: 'POST', body: JSON.stringify(payload) });

export async function uploadAdminMedia(password, file, { type, title, isCover }, onStep) {
  onStep?.('Preparing upload…');
  const signed = await adminReq('/api/admin/media/sign', password, {
    method: 'POST',
    body: JSON.stringify({ filename: file.name, contentType: file.type })
  });

  onStep?.(`Uploading ${signed.kind}…`);
  const uploadHeaders = { 'Content-Type': file.type || 'application/octet-stream' };
  if (signed.mode === 'local') uploadHeaders['x-admin-password'] = password;

  const putRes = await fetch(signed.uploadUrl.startsWith('/') ? BASE + signed.uploadUrl : signed.uploadUrl, {
    method: 'PUT',
    headers: uploadHeaders,
    body: file
  });
  if (!putRes.ok) {
    const detail = await putRes.text().catch(() => '');
    throw new Error(`Upload failed (${putRes.status})${detail ? `: ${detail}` : ''}`);
  }

  onStep?.('Saving to gallery…');
  return adminReq('/api/admin/media', password, {
    method: 'POST',
    body: JSON.stringify({
      type,
      kind: signed.kind,
      title,
      url: signed.publicUrl,
      storagePath: signed.storagePath,
      isCover
    })
  });
}
