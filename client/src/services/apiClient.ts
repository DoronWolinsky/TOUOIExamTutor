import { auth } from '../firebase/config';

const BASE = '/api';

async function getToken(): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Not authenticated');
  return user.getIdToken();
}

async function request<T>(method: string, path: string, body?: unknown, token?: string): Promise<T> {
  const tok = token ?? await getToken();
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tok}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  let json: any;
  try {
    json = await res.json();
  } catch {
    throw new Error(`Server error (${res.status} ${res.statusText})`);
  }
  if (!json.success) throw new Error(json.error || `Request failed (${res.status})`);
  return json.data as T;
}

export const apiClient = {
  get: <T>(path: string, token?: string) => request<T>('GET', path, undefined, token),
  post: <T>(path: string, body?: unknown, token?: string) => request<T>('POST', path, body, token),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),
};

export async function uploadFile(path: string, file: File, category: string): Promise<unknown> {
  const tok = await getToken();
  const form = new FormData();
  form.append('file', file);
  form.append('category', category);
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tok}` },
    body: form,
  });
  let json: any;
  try { json = await res.json(); } catch { throw new Error(`Upload failed (${res.status})`); }
  if (!json.success) throw new Error(json.error || 'Upload failed');
  return json.data;
}
