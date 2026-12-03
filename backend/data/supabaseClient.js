export const supabaseUrl = () =>
  (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '').replace(/\/rest\/v1$/i, '');

export const supabaseKey = () => (process.env.SUPABASE_SERVICE_KEY || '').trim();

export const useSupabase = () => Boolean(supabaseUrl() && supabaseKey());

export function supabaseHeaders(extra = {}, withJson = true) {
  const key = supabaseKey();
  const headers = {
    apikey: key,
    ...(withJson ? { 'Content-Type': 'application/json' } : {}),
    ...extra
  };
  // Legacy service_role JWTs require Authorization: Bearer, while new sb_secret_ keys must NOT be sent as Bearer JWTs.
  if (!key.startsWith('sb_')) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

export async function supabaseRest(endpoint, options = {}) {
  const hasBody = options.body !== undefined;
  const res = await fetch(`${supabaseUrl()}/rest/v1/${endpoint}`, {
    ...options,
    headers: supabaseHeaders(options.headers, hasBody)
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Supabase error (${res.status}): ${detail}`);
  }
  return res.status === 204 ? null : res.json();
}
