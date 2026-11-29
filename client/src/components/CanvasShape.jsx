import { Rect, Circle, Text, Star, RegularPolygon } from 'react-konva';

/**
 * Renders a single shape or text element and normalizes drag/resize/rotate events.
 * Supports: rect, circle, text, star, triangle.
 * Each shape respects fill, stroke, strokeWidth, opacity, cornerRadius (rect).
 */
function CanvasShape({ element, onSelect, onChange, registerRef }) {
  const commonProps = {
    id: element.id,
    x: element.x,
    y: element.y,
    rotation: element.rotation || 0,
    fill: element.fill || 'transparent',
    stroke: element.stroke || undefined,
    strokeWidth: element.strokeWidth || 0,
    opacity: element.opacity !== undefined ? element.opacity : 1,
    draggable: true,
    onClick: (e) => { e.cancelBubble = true; onSelect(element.id); },
    onTap: (e) => { e.cancelBubble = true; onSelect(element.id); },
    onDragStart: () => onSelect(element.id),
    onDragEnd: (e) => {
      onChange(element.id, {
        x: Math.round(e.target.x()),
        y: Math.round(e.target.y()),
      });
    },
    onTransformEnd: (e) => {
      const node = e.target;
      const scaleX = node.scaleX();
      const scaleY = node.scaleY();
      node.scaleX(1);
      node.scaleY(1);

      const updates = {
        x: Math.round(node.x()),
        y: Math.round(node.y()),
        rotation: Math.round(node.rotation()),
      };

      if (element.type === 'rect') {
        updates.width = Math.max(10, Math.round(node.width() * scaleX));
        updates.height = Math.max(10, Math.round(node.height() * scaleY));
      } else if (element.type === 'circle') {
        updates.radius = Math.max(10, Math.round((element.radius || 50) * Math.max(scaleX, scaleY)));
      } else if (element.type === 'star') {
        const scale = Math.max(scaleX, scaleY);
        updates.outerRadius = Math.max(15, Math.round((element.outerRadius || 60) * scale));
        updates.innerRadius = Math.max(5, Math.round((element.innerRadius || 30) * scale));
      } else if (element.type === 'triangle') {
        updates.width = Math.max(10, Math.round((element.width || 120) * scaleX));
        updates.height = Math.max(10, Math.round((element.height || 100) * scaleY));
      } else if (element.type === 'text') {
        updates.width = Math.max(40, Math.round(node.width() * scaleX));
        updates.fontSize = Math.max(8, Math.min(200, Math.round((element.fontSize || 24) * scaleY)));
      }

      onChange(element.id, updates);
    },
    ref: (node) => registerRef(element.id, node),
  };

  if (element.type === 'rect') {
    return (
      <Rect
        {...commonProps}
        width={element.width || 120}
        height={element.height || 80}
        cornerRadius={element.cornerRadius || 0}
      />
    );
  }

  if (element.type === 'circle') {
    return <Circle {...commonProps} radius={element.radius || 50} />;
  }

  if (element.type === 'star') {
    return (
      <Star
        {...commonProps}
        numPoints={element.numPoints || 5}
        innerRadius={element.innerRadius || 30}
        outerRadius={element.outerRadius || 60}
      />
    );
  }

  if (element.type === 'triangle') {
    // Konva RegularPolygon with 3 sides = triangle
    return (
      <RegularPolygon
        {...commonProps}
        sides={3}
        radius={Math.min(element.width || 120, element.height || 100) / 2}
      />
    );
  }

  // text
  return (
    <Text
      {...commonProps}
      text={element.text || 'Text'}
      fontSize={element.fontSize || 24}
      fontFamily={element.fontFamily || 'Inter'}
      fontStyle={element.fontStyle || 'normal'}
      align={element.align || 'left'}
      width={element.width || 200}
    />
  );
}

export default CanvasShape;
