/**
 * Creates a new element object with sensible defaults based on its type.
 * Now includes stroke, opacity, strokeWidth, cornerRadius, fontFamily, fontStyle, align.
 */
export function createDefaultElement(type, index = 0, isHollow = false) {
  const id = `el_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const offset = (index % 8) * 22;

  // Rotate through a nice set of starter colors
  const fillColors = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#06b6d4', '#f97316'];
  const baseColor = fillColors[index % fillColors.length];
  const fill = isHollow ? '' : baseColor;
  const stroke = isHollow ? baseColor : '';
  const strokeWidth = isHollow ? 2 : 0;

  if (type === 'rect') {
    return {
      id, type: 'rect',
      x: 100 + offset, y: 90 + offset,
      width: 160, height: 100,
      rotation: 0,
      fill,
      stroke, strokeWidth,
      cornerRadius: 0,
      opacity: 1,
    };
  }

  if (type === 'circle') {
    return {
      id, type: 'circle',
      x: 240 + offset, y: 200 + offset,
      radius: 55,
      rotation: 0,
      fill,
      stroke, strokeWidth,
      opacity: 1,
    };
  }

  if (type === 'star') {
    return {
      id, type: 'star',
      x: 200 + offset, y: 180 + offset,
      numPoints: 5,
      innerRadius: 30,
      outerRadius: 60,
      rotation: 0,
      fill,
      stroke, strokeWidth,
      opacity: 1,
    };
  }

  if (type === 'triangle') {
    return {
      id, type: 'triangle',
      x: 200 + offset, y: 180 + offset,
      width: 120, height: 100,
      rotation: 0,
      fill,
      stroke, strokeWidth,
      opacity: 1,
    };
  }

  // text
  return {
    id, type: 'text',
    x: 140 + offset, y: 150 + offset,
    width: 220,
    text: 'Sample Text',
    fontSize: 26,
    fontFamily: 'Inter',
    fontStyle: 'normal',
    align: 'left',
    rotation: 0,
    fill: '#0f172a',
    stroke: '', strokeWidth: 0,
    opacity: 1,
  };
}
