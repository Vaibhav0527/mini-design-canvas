/**
 * Helper utilities for rendering specialized pencil brush styles:
 * - Sparkle (Glitter stars along stroke)
 * - Spray (Airbrush scatter droplets)
 * - Calligraphy offset calculations
 */

// Simple deterministic pseudo-random generator from index & seed
function pseudoRandom(seed, idx) {
  const x = Math.sin(seed * 12.9898 + idx * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Computes deterministic sparkle star positions along a points array.
 */
export function getSparkleParticles(points = [], strokeWidth = 3, mainColor = '#f59e0b', seed = 42) {
  if (!points || points.length < 2) return [];

  const particles = [];
  const sparkleColors = [mainColor, '#fbbf24', '#fef08a', '#ffffff', '#ec4899', '#a855f7'];

  // Sample points along the trajectory
  const step = Math.max(2, Math.floor(18 / Math.max(1, strokeWidth)));
  let pIdx = 0;

  for (let i = 0; i + 1 < points.length; i += step * 2) {
    const px = points[i];
    const py = points[i + 1];

    pIdx++;
    const r1 = pseudoRandom(seed, pIdx * 3);
    const r2 = pseudoRandom(seed, pIdx * 3 + 1);
    const r3 = pseudoRandom(seed, pIdx * 3 + 2);
    const r4 = pseudoRandom(seed, pIdx * 3 + 3);

    const jitter = strokeWidth * 2;
    const x = px + (r1 - 0.5) * jitter;
    const y = py + (r2 - 0.5) * jitter;

    // Outer radius of the 4-point sparkle star
    const baseSize = Math.max(4, strokeWidth * 1.6);
    const size = baseSize * (0.6 + r3 * 0.8);
    const rotation = Math.round(r4 * 90);
    const color = sparkleColors[Math.floor(r1 * sparkleColors.length)];

    particles.push({
      id: `sp_${pIdx}`,
      x,
      y,
      outerRadius: size,
      innerRadius: size * 0.28,
      rotation,
      fill: color,
    });
  }

  return particles;
}

/**
 * Computes deterministic spray droplets along a points array.
 */
export function getSprayParticles(points = [], strokeWidth = 6, color = '#0f172a', seed = 77) {
  if (!points || points.length < 2) return [];

  const droplets = [];
  const radiusRange = Math.max(12, strokeWidth * 3.5);
  let pIdx = 0;

  for (let i = 0; i + 1 < points.length; i += 4) {
    const px = points[i];
    const py = points[i + 1];

    // Emit 4-6 droplets per sample point
    const count = 4;
    for (let j = 0; j < count; j++) {
      pIdx++;
      const angle = pseudoRandom(seed, pIdx * 2) * Math.PI * 2;
      const dist = Math.sqrt(pseudoRandom(seed, pIdx * 2 + 1)) * radiusRange;
      const x = px + Math.cos(angle) * dist;
      const y = py + Math.sin(angle) * dist;
      const r = 0.8 + pseudoRandom(seed, pIdx * 3) * 1.8;
      const opacity = 0.3 + pseudoRandom(seed, pIdx * 4) * 0.5;

      droplets.push({
        id: `dp_${pIdx}`,
        x,
        y,
        radius: r,
        opacity,
        fill: color,
      });
    }
  }

  return droplets;
}

export const BRUSH_TYPES = [
  { id: 'normal',      label: 'Standard',    icon: '✏️', hint: 'Smooth pencil vector stroke' },
  { id: 'sparkle',     label: 'Sparkle ✨',  icon: '✨', hint: 'Glitter & shimmering stars' },
  { id: 'neon',        label: 'Neon Glow',   icon: '⚡', hint: 'Glowing fluorescent stroke' },
  { id: 'highlighter', label: 'Marker',      icon: '🖍️', hint: 'Translucent wide marker' },
  { id: 'calligraphy', label: 'Calligraphy', icon: '🖋️', hint: 'Angled chisel pen nib' },
  { id: 'dashed',      label: 'Dashed',      icon: '╌╌', hint: 'Clean dashed line' },
  { id: 'dotted',      label: 'Dotted',      icon: '⋯⋯', hint: 'Fine dotted line' },
  { id: 'spray',       label: 'Spray',       icon: '💨', hint: 'Airbrush spray droplets' },
];
