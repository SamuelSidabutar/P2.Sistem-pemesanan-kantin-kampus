export interface PesananItemPayload {
  menu_id: number;
  qty: number;
}

export interface CreatePesananPayload {
  kios_id: number;
  meja_id?: number | null;
  catatan?: string;
  items: PesananItemPayload[];
}

export interface UpdateStatusPayload {
  status: string;
}

export interface ApiError extends Error {
  status: number;
  details?: unknown;
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');
const AUTH_MODE = import.meta.env.VITE_AUTH_MODE ?? 'bearer';

function buildHeaders(token?: string): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (AUTH_MODE === 'bearer' && token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function parseError(res: Response, fallbackMsg: string): Promise<ApiError> {
  let details: unknown = null;
  try {
    details = await res.json();
  } catch {
    details = null;
  }
  const err = new Error(`${fallbackMsg} (${res.status})`) as ApiError;
  err.status = res.status;
  err.details = details;
  return err;
}

export async function createPesanan(payload: CreatePesananPayload, token?: string) {
  const res = await fetch(`${API_BASE}/api/pesanans`, {
    method: 'POST',
    headers: buildHeaders(token),
    credentials: AUTH_MODE === 'cookie' ? 'include' : 'same-origin',
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw await parseError(res, 'POST /api/pesanans gagal');
  return res.json();
}

export async function updateStatusPesanan(
  pesananId: number | string,
  payload: UpdateStatusPayload,
  token?: string
) {
  const res = await fetch(`${API_BASE}/api/pesanans/${pesananId}/status`, {
    method: 'PATCH',
    headers: buildHeaders(token),
    credentials: AUTH_MODE === 'cookie' ? 'include' : 'same-origin',
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw await parseError(res, `PATCH /api/pesanans/${pesananId}/status gagal`);
  }
  return res.json();
}
