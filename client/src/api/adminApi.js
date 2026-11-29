import { API_BASE_URL } from './canvasApi.js';

async function request(path, options) {
  const response = await fetch(`${API_BASE_URL}/admin/accounts${path}`, { credentials: 'include', ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      window.dispatchEvent(new Event('canvas-access-changed'));
    }
    throw new Error(data.message || 'Could not reach account management.');
  }
  return data;
}

export async function fetchAccounts() {
  return (await request('')).accounts;
}

export async function setUserAccess(id, status) {
  const { account } = await request(`/${encodeURIComponent(id)}/access`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  return account;
}

export async function deleteUserAccount(id) {
  await request(`/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
