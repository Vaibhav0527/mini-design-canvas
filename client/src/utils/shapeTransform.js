// Bake the live Konva transform into the dimensions stored by the editor.
export function finishShapeTransform(element, node) {
  const scaleX = node.scaleX();
  const scaleY = node.scaleY();
  const absScaleX = Math.abs(scaleX);
  const absScaleY = Math.abs(scaleY);
  node.scaleX(1);
  node.scaleY(1);

  const updates = {
    x: Math.round(node.x()),
    y: Math.round(node.y()),
    rotation: Math.round(node.rotation()),
  };

  if (element.type === 'rect' || element.type === 'image') {
    updates.width = Math.max(10, Math.round((element.width || node.width()) * absScaleX));
    updates.height = Math.max(10, Math.round((element.height || node.height()) * absScaleY));
  } else if (element.type === 'circle') {
    // Use whichever axis changed most so side handles shrink and grow cleanly
    const dominantScale =
      Math.abs(absScaleX - 1) >= Math.abs(absScaleY - 1) ? absScaleX : absScaleY;
    updates.radius = Math.max(10, Math.round((element.radius || 50) * dominantScale));
  } else if (element.type === 'star') {
    const dominantScale =
      Math.abs(absScaleX - 1) >= Math.abs(absScaleY - 1) ? absScaleX : absScaleY;
    updates.outerRadius = Math.max(15, Math.round((element.outerRadius || 60) * dominantScale));
    updates.innerRadius = Math.max(5, Math.round((element.innerRadius || 30) * dominantScale));
  } else if (element.type === 'triangle') {
    updates.width = Math.max(10, Math.round((element.width || 120) * absScaleX));
    updates.height = Math.max(10, Math.round((element.height || 100) * absScaleY));
  } else if (element.type === 'text') {
    updates.width = Math.max(40, Math.round((element.width || node.width()) * absScaleX));
    // Side-handle drags only adjust wrapping width without stretching font size
    if (Math.abs(absScaleY - 1) > 0.01) {
      updates.fontSize = Math.max(
        8,
        Math.min(200, Math.round((element.fontSize || 24) * absScaleY))
      );
    }
  } else if (element.type === 'pencil' || element.type === 'line') {
    updates.points = (element.points || []).map((v, i) =>
      Math.round((i % 2 === 0 ? v * scaleX : v * scaleY) * 10) / 10
    );
  }

  return updates;
}
