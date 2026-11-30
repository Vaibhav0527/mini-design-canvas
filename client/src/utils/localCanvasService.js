const STORAGE_PREFIX = 'mini_canvas_saved_canvases';

function storageKey(accountId) {
  return `${STORAGE_PREFIX}_${accountId || 'guest'}`;
}

/**
 * Returns list of all locally saved canvases for the given account from localStorage.
 */
export function getLocalCanvases(accountId) {
  try {
    const raw = localStorage.getItem(storageKey(accountId));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Saves or updates a canvas for the given account in localStorage.
 */
export function saveLocalCanvas(canvas, accountId) {
  try {
    const list = getLocalCanvases(accountId);
    const id = canvas._id || canvas.id || `local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const now = new Date().toISOString();
    const existingIndex = list.findIndex((c) => (c._id || c.id) === id);

    const doc = {
      _id: id,
      name: canvas.name || 'Untitled Canvas',
      elements: canvas.elements || [],
      updatedAt: now,
      createdAt: existingIndex >= 0 ? list[existingIndex].createdAt : now,
      isLocal: true,
    };

    if (existingIndex >= 0) {
      list[existingIndex] = doc;
    } else {
      list.unshift(doc);
    }

    localStorage.setItem(storageKey(accountId), JSON.stringify(list));
    return doc;
  } catch (err) {
    console.error('Failed to save to localStorage:', err);
    return null;
  }
}

/**
 * Deletes a canvas from localStorage by ID for the given account.
 */
export function deleteLocalCanvas(id, accountId) {
  try {
    const list = getLocalCanvases(accountId);
    const filtered = list.filter((c) => (c._id || c.id) !== id);
    localStorage.setItem(storageKey(accountId), JSON.stringify(filtered));
  } catch (err) {
    console.error('Failed to delete from localStorage:', err);
  }
}

/**
 * Finds a canvas by ID from localStorage for the given account.
 */
export function getLocalCanvasById(id, accountId) {
  const list = getLocalCanvases(accountId);
  return list.find((c) => (c._id || c.id) === id) || null;
}
