/**
 * Calculates the bounding box (minX, minY, maxX, maxY) for any canvas element.
 */
export function getElementBounds(el) {
  if (!el) return { minX: 0, minY: 0, maxX: 0, maxY: 0 };

  if (el.type === 'rect' || el.type === 'image') {
    const w = el.width || 120;
    const h = el.height || 80;
    return {
      minX: el.x,
      minY: el.y,
      maxX: el.x + w,
      maxY: el.y + h,
    };
  }

  if (el.type === 'circle') {
    const r = el.radius || 50;
    return {
      minX: el.x - r,
      minY: el.y - r,
      maxX: el.x + r,
      maxY: el.y + r,
    };
  }

  if (el.type === 'triangle') {
    const w = el.width || 120;
    const h = el.height || 100;
    return {
      minX: el.x,
      minY: el.y,
      maxX: el.x + w,
      maxY: el.y + h,
    };
  }

  if (el.type === 'star') {
    const r = el.outerRadius || 60;
    return {
      minX: el.x - r,
      minY: el.y - r,
      maxX: el.x + r,
      maxY: el.y + r,
    };
  }

  if (el.type === 'text') {
    const w = el.width || 200;
    const h = (el.fontSize || 24) * 1.5;
    return {
      minX: el.x,
      minY: el.y,
      maxX: el.x + w,
      maxY: el.y + h,
    };
  }

  if (el.type === 'pencil' || el.type === 'line') {
    const pts = el.points || [];
    if (pts.length < 2) {
      return { minX: el.x, minY: el.y, maxX: el.x + 10, maxY: el.y + 10 };
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (let i = 0; i < pts.length; i += 2) {
      const px = pts[i] + (el.x || 0);
      const py = pts[i + 1] + (el.y || 0);
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }

    // Add slight padding for stroke thickness
    const pad = Math.max(4, (el.strokeWidth || 2) * 2);
    return {
      minX: minX - pad,
      minY: minY - pad,
      maxX: maxX + pad,
      maxY: maxY + pad,
    };
  }

  return {
    minX: el.x,
    minY: el.y,
    maxX: el.x + 60,
    maxY: el.y + 60,
  };
}

/**
 * Checks if two bounding boxes intersect.
 */
export function boundsIntersect(b1, b2) {
  return !(
    b2.minX > b1.maxX ||
    b2.maxX < b1.minX ||
    b2.minY > b1.maxY ||
    b2.maxY < b1.minY
  );
}
