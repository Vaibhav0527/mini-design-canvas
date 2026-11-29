const STORAGE_KEY = 'mini_canvas_saved_canvases';

/**
 * Returns list of all locally saved canvases from localStorage.
 */
export function getLocalCanvases() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Saves or updates a canvas in localStorage.
 */
export function saveLocalCanvas(canvas) {
  try {
    const list = getLocalCanvases();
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

    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    return doc;
  } catch (err) {
    console.error('Failed to save to localStorage:', err);
    return canvas;
  }
}

/**
 * Deletes a canvas from localStorage by ID.
 */
export function deleteLocalCanvas(id) {
  try {
    const list = getLocalCanvases();
    const filtered = list.filter((c) => (c._id || c.id) !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  } catch (err) {
    console.error('Failed to delete from localStorage:', err);
  }
}

/**
 * Finds a canvas by ID from localStorage.
 */
export function getLocalCanvasById(id) {
  const list = getLocalCanvases();
  return list.find((c) => (c._id || c.id) === id) || null;
}
