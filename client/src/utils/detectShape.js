/**
 * Analyzes freehand pencil points and detects if they form a known shape.
 *
 * Returns an object  { type, ...shapeParams }  or null if no shape is detected.
 * Supported: 'circle', 'rect', 'triangle'
 */

// Convert flat [x0,y0,x1,y1,...] array → [{x,y},...] objects
function toCoords(points) {
  const out = [];
  for (let i = 0; i + 1 < points.length; i += 2) {
    out.push({ x: points[i], y: points[i + 1] });
  }
  return out;
}

// Bounding box of coordinate list
function bbox(coords) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const { x, y } of coords) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return { minX, minY, maxX, maxY, w: maxX - minX, h: maxY - minY };
}

// Geometric centroid
function centroid(coords) {
  const n = coords.length;
  const sumX = coords.reduce((s, p) => s + p.x, 0);
  const sumY = coords.reduce((s, p) => s + p.y, 0);
  return { x: sumX / n, y: sumY / n };
}

// Distance between two points
function dist(a, b) {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

// Is the path roughly closed? (start near end)
function isClosed(coords, tolerance = 0.25) {
  const box = bbox(coords);
  const size = Math.max(box.w, box.h);
  const d = dist(coords[0], coords[coords.length - 1]);
  return d < size * tolerance;
}

// --- Circle ---
function tryCircle(coords) {
  const c = centroid(coords);
  const radii = coords.map((p) => dist(p, c));
  const avgR = radii.reduce((s, r) => s + r, 0) / radii.length;
  const variance = radii.reduce((s, r) => s + (r - avgR) ** 2, 0) / radii.length;
  const stdDev = Math.sqrt(variance);
  const confidence = 1 - stdDev / (avgR || 1);
  return { confidence, cx: c.x, cy: c.y, radius: avgR };
}

// --- Rectangle ---
function tryRect(coords) {
  const box = bbox(coords);
  const { minX, minY, maxX, maxY, w, h } = box;
  if (w < 10 || h < 10) return { confidence: 0 };

  // For each point, compute distance to nearest rectangle edge
  let totalError = 0;
  for (const { x, y } of coords) {
    const dLeft   = Math.abs(x - minX);
    const dRight  = Math.abs(x - maxX);
    const dTop    = Math.abs(y - minY);
    const dBottom = Math.abs(y - maxY);
    totalError += Math.min(dLeft, dRight, dTop, dBottom);
  }
  const avgError = totalError / coords.length;
  const diagonal = Math.sqrt(w * w + h * h);
  const confidence = 1 - avgError / (diagonal * 0.5);

  return {
    confidence,
    x: minX,
    y: minY,
    width: w,
    height: h,
  };
}

// --- Triangle ---
// Find the 3 'corner' points by simplifying the path and picking 3 extremes
function tryTriangle(coords) {
  const box = bbox(coords);
  const { minX, minY, maxX, maxY } = box;
  const center = centroid(coords);

  // Pick 3 points that are farthest from centroid
  const sorted = [...coords].sort((a, b) => dist(b, center) - dist(a, center));
  const corners = [sorted[0]];

  // Add points that are far from already-chosen corners
  for (const p of sorted.slice(1)) {
    if (corners.every((c) => dist(p, c) > (Math.max(box.w, box.h)) * 0.3)) {
      corners.push(p);
      if (corners.length === 3) break;
    }
  }

  if (corners.length < 3) return { confidence: 0 };

  // Measure how well actual path approximates these 3 corners
  let totalError = 0;
  for (const p of coords) {
    const minD = Math.min(...corners.map((c) => dist(p, c)));
    // For triangle, points should lie roughly on the 3 sides
    // Simplified: check distance to nearest edge formed by corners
    const edges = [
      [corners[0], corners[1]],
      [corners[1], corners[2]],
      [corners[2], corners[0]],
    ];
    const edgeDist = Math.min(
      ...edges.map(([a, b]) => pointToSegmentDist(p, a, b))
    );
    totalError += edgeDist;
  }
  const avgError = totalError / coords.length;
  const diagonal = Math.sqrt(box.w * box.w + box.h * box.h);
  const confidence = 1 - avgError / (diagonal * 0.5);

  return {
    confidence,
    x: minX,
    y: minY,
    width: box.w,
    height: box.h,
  };
}

// Point to line segment distance
function pointToSegmentDist(p, a, b) {
  const ab = { x: b.x - a.x, y: b.y - a.y };
  const ap = { x: p.x - a.x, y: p.y - a.y };
  const len2 = ab.x * ab.x + ab.y * ab.y;
  if (len2 === 0) return dist(p, a);
  const t = Math.max(0, Math.min(1, (ap.x * ab.x + ap.y * ab.y) / len2));
  return dist(p, { x: a.x + t * ab.x, y: a.y + t * ab.y });
}

/**
 * Main export: given flat points array, returns detected shape params or null.
 */
export function detectShape(points) {
  const coords = toCoords(points);

  // Need at least 15 points and a closed path
  if (coords.length < 15) return null;
  if (!isClosed(coords)) return null;

  const box = bbox(coords);
  if (box.w < 20 || box.h < 20) return null;

  const circleResult  = tryCircle(coords);
  const rectResult    = tryRect(coords);
  const triResult     = tryTriangle(coords);

  // Pick the best confident match above its threshold
  const candidates = [
    { type: 'circle',   threshold: 0.78, ...circleResult },
    { type: 'rect',     threshold: 0.72, ...rectResult },
    { type: 'triangle', threshold: 0.65, ...triResult },
  ].filter((c) => c.confidence >= c.threshold);

  if (candidates.length === 0) return null;

  // Pick highest confidence
  candidates.sort((a, b) => b.confidence - a.confidence);
  const best = candidates[0];

  if (best.type === 'circle') {
    return {
      type: 'circle',
      x: Math.round(best.cx),
      y: Math.round(best.cy),
      radius: Math.round(Math.max(best.radius, 15)),
    };
  }

  return {
    type: best.type,
    x: Math.round(best.x),
    y: Math.round(best.y),
    width: Math.round(Math.max(best.width, 20)),
    height: Math.round(Math.max(best.height, 20)),
  };
}
