/**
 * Creates a new element object with sensible defaults based on its type.
 */
export function createDefaultElement(type, index = 0) {
  const id = `el_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const offset = (index % 6) * 20;

  if (type === 'rect') {
    return {
      id,
      type: 'rect',
      x: 120 + offset,
      y: 100 + offset,
      width: 160,
      height: 100,
      rotation: 0,
      fill: '#3b82f6',
    };
  }

  if (type === 'circle') {
    return {
      id,
      type: 'circle',
      x: 260 + offset,
      y: 220 + offset,
      radius: 55,
      rotation: 0,
      fill: '#10b981',
    };
  }

  return {
    id,
    type: 'text',
    x: 160 + offset,
    y: 160 + offset,
    width: 220,
    text: 'Sample Text',
    fontSize: 24,
    rotation: 0,
    fill: '#0f172a',
  };
}
