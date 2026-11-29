const ALLOWED_TYPES = ['rect', 'circle', 'text', 'star', 'triangle', 'pencil', 'line', 'image'];

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Validates incoming canvas payload for create and update requests.
 * Returns { error } when invalid, or { data } with sanitized fields when valid.
 */
export function validateCanvasPayload(body, { isUpdate = false } = {}) {
  if (!body || typeof body !== 'object') {
    return { error: 'Request body must be a JSON object' };
  }

  const data = {};

  // Name validation (required on create, optional on update)
  if (!isUpdate || body.name !== undefined) {
    if (typeof body.name !== 'string' || body.name.trim().length === 0) {
      return { error: 'Canvas name is required and must be a non-empty string' };
    }
    if (body.name.trim().length > 100) {
      return { error: 'Canvas name cannot exceed 100 characters' };
    }
    data.name = body.name.trim();
  }

  // Elements validation
  if (body.elements !== undefined) {
    if (!Array.isArray(body.elements)) {
      return { error: 'Elements must be an array' };
    }

    for (let i = 0; i < body.elements.length; i += 1) {
      const el = body.elements[i];
      if (!el || typeof el !== 'object') {
        return { error: `Element at index ${i} must be an object` };
      }
      if (typeof el.id !== 'string' || el.id.trim().length === 0) {
        return { error: `Element at index ${i} must have a valid string id` };
      }
      if (!ALLOWED_TYPES.includes(el.type)) {
        return { error: `Element at index ${i} has invalid type "${el.type}"` };
      }
      if (el.x !== undefined && !isFiniteNumber(el.x)) {
        return { error: `Element "${el.id}" has invalid x coordinate` };
      }
      if (el.y !== undefined && !isFiniteNumber(el.y)) {
        return { error: `Element "${el.id}" has invalid y coordinate` };
      }
      if (el.rotation !== undefined && !isFiniteNumber(el.rotation)) {
        return { error: `Element "${el.id}" has invalid rotation` };
      }
      if (el.width !== undefined && (!isFiniteNumber(el.width) || el.width < 1)) {
        return { error: `Element "${el.id}" width must be a number >= 1` };
      }
      if (el.height !== undefined && (!isFiniteNumber(el.height) || el.height < 1)) {
        return { error: `Element "${el.id}" height must be a number >= 1` };
      }
      if (el.radius !== undefined && (!isFiniteNumber(el.radius) || el.radius < 1)) {
        return { error: `Element "${el.id}" radius must be a number >= 1` };
      }
      if (el.fontSize !== undefined && (!isFiniteNumber(el.fontSize) || el.fontSize < 8 || el.fontSize > 200)) {
        return { error: `Element "${el.id}" fontSize must be between 8 and 200` };
      }
      if (el.type === 'image' && (typeof el.src !== 'string' || el.src.trim().length === 0)) {
        return { error: `Image element "${el.id}" must have a valid src` };
      }
    }

    data.elements = body.elements;
  }

  if (isUpdate && data.name === undefined && data.elements === undefined) {
    return { error: 'Provide at least name or elements to update' };
  }

  return { data };
}
