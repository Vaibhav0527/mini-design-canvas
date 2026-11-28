import { Rect, Circle, Text } from 'react-konva';

/**
 * Renders a single shape or text element on the Konva layer and normalizes
 * drag/resize/rotate events back into plain state coordinates.
 */
function CanvasShape({ element, onSelect, onChange, registerRef }) {
  const commonProps = {
    id: element.id,
    x: element.x,
    y: element.y,
    rotation: element.rotation || 0,
    fill: element.fill,
    draggable: true,
    onClick: (e) => {
      e.cancelBubble = true;
      onSelect(element.id);
    },
    onTap: (e) => {
      e.cancelBubble = true;
      onSelect(element.id);
    },
    onDragStart: () => {
      onSelect(element.id);
    },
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

      // Reset scale back to 1 so dimensions store true pixel sizes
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
        const nextRadius = Math.round((element.radius || 50) * Math.max(scaleX, scaleY));
        updates.radius = Math.max(10, nextRadius);
      } else if (element.type === 'text') {
        updates.width = Math.max(40, Math.round(node.width() * scaleX));
        const nextFontSize = Math.round((element.fontSize || 24) * scaleY);
        updates.fontSize = Math.max(8, Math.min(200, nextFontSize));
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
        cornerRadius={2}
      />
    );
  }

  if (element.type === 'circle') {
    return <Circle {...commonProps} radius={element.radius || 50} />;
  }

  return (
    <Text
      {...commonProps}
      text={element.text || 'Text'}
      fontSize={element.fontSize || 24}
      width={element.width || 200}
    />
  );
}

export default CanvasShape;
