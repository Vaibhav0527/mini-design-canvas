import { API_BASE_URL } from './canvasApi.js';

async function requestAccount(path, options) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/auth/${path}`, { credentials: 'include', ...options });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Could not reach the account service. Try again.');
  }

  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !('user' in data)) {
    throw new Error(data.message || 'The account service is temporarily unavailable.');
  }
  return data.user;
}

export function loadSession(signal) {
  return requestAccount('session', { signal });
}

export function submitAccount(path, credentials) {
  return requestAccount(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  });
}

export function signOut() {
  return requestAccount('logout', { method: 'POST' });
}
