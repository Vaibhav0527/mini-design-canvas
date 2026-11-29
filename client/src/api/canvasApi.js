const rawApiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').trim().replace(/\/+$/, '');
export const API_BASE_URL = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`;

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      window.dispatchEvent(new Event('canvas-access-changed'));
    }
    throw new Error(data.message || `Request failed with status ${response.status}`);
  }

  return data;
}

export function fetchCanvases() {
  return request('/canvases');
}

export function fetchCanvasById(id) {
  return request(`/canvases/${id}`);
}

export function createCanvas(payload) {
  return request('/canvases', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateCanvas(id, payload) {
  return request(`/canvases/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteCanvas(id) {
  return request(`/canvases/${id}`, {
    method: 'DELETE',
  });
}
