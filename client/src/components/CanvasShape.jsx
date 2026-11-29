import { Rect, Circle, Text, Star, RegularPolygon, Line } from 'react-konva';

/**
 * Renders any element type: rect, circle, text, star, triangle, pencil, line.
 * Normalizes Konva Transformer drag/resize/rotate events back to plain state values.
 */
function CanvasShape({ element, onSelect, onChange, registerRef }) {
  // Common event props shared by every shape type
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
    onTap:   (e) => { e.cancelBubble = true; onSelect(element.id); },
    onDragStart: () => onSelect(element.id),
    onDragEnd: (e) => onChange(element.id, {
      x: Math.round(e.target.x()),
      y: Math.round(e.target.y()),
    }),
    // Called AFTER Transformer finishes resize/rotate.
    // We read the accumulated scaleX/scaleY, convert to real pixel sizes,
    // then reset scale to 1 so stored values are always in true pixels.
    onTransformEnd: (e) => {
      const node   = e.target;
      const scaleX = node.scaleX();
      const scaleY = node.scaleY();
      node.scaleX(1);
      node.scaleY(1);

      const updates = {
        x:        Math.round(node.x()),
        y:        Math.round(node.y()),
        rotation: Math.round(node.rotation()),
      };

      if (element.type === 'rect') {
        updates.width  = Math.max(10, Math.round(node.width()  * scaleX));
        updates.height = Math.max(10, Math.round(node.height() * scaleY));
      } else if (element.type === 'circle') {
        const scale = Math.max(scaleX, scaleY);
        updates.radius = Math.max(10, Math.round((element.radius || 50) * scale));
      } else if (element.type === 'star') {
        const scale = Math.max(scaleX, scaleY);
        updates.outerRadius = Math.max(15, Math.round((element.outerRadius || 60) * scale));
        updates.innerRadius = Math.max(5,  Math.round((element.innerRadius || 30) * scale));
      } else if (element.type === 'triangle') {
        const curRadius = Math.min(element.width || 120, element.height || 100) / 2;
        updates.width  = Math.max(10, Math.round((element.width  || 120) * scaleX));
        updates.height = Math.max(10, Math.round((element.height || 100) * scaleY));
      } else if (element.type === 'text') {
        updates.width    = Math.max(40,  Math.round(node.width() * scaleX));
        updates.fontSize = Math.max(8, Math.min(200, Math.round((element.fontSize || 24) * scaleY)));
      } else if (element.type === 'pencil' || element.type === 'line') {
        // Lines scale their points array
        const pts = (element.points || []).map((v, i) =>
          Math.round(i % 2 === 0 ? v * scaleX : v * scaleY)
        );
        updates.points = pts;
      }

      onChange(element.id, updates);
    },
    ref: (node) => registerRef(element.id, node),
  };

  // ── Rect ───────────────────────────────────────────────────────────────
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

  // ── Circle ─────────────────────────────────────────────────────────────
  if (element.type === 'circle') {
    return <Circle {...commonProps} radius={element.radius || 50} />;
  }

  // ── Star ───────────────────────────────────────────────────────────────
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

  // ── Triangle (3-sided regular polygon) ─────────────────────────────────
  if (element.type === 'triangle') {
    const r = Math.min(element.width || 120, element.height || 100) / 2;
    return (
      <RegularPolygon
        {...commonProps}
        sides={3}
        radius={Math.max(10, r)}
      />
    );
  }

  // ── Freehand pencil path ─────────────────────────────────────────────
  if (element.type === 'pencil') {
    return (
      <Line
        {...commonProps}
        points={element.points || []}
        stroke={element.stroke || element.fill || '#0f172a'}
        strokeWidth={element.strokeWidth || 2}
        fill={undefined}             // pencil has no fill
        tension={0.4}                // smooth bezier curve through points
        lineCap="round"
        lineJoin="round"
        hitStrokeWidth={12}          // easier to click thin lines
      />
    );
  }

  // ── Straight line ───────────────────────────────────────────────────
  if (element.type === 'line') {
    return (
      <Line
        {...commonProps}
        points={element.points || [0, 0, 100, 0]}
        stroke={element.stroke || element.fill || '#0f172a'}
        strokeWidth={element.strokeWidth || 2}
        fill={undefined}
        lineCap="round"
        hitStrokeWidth={12}
      />
    );
  }

  // ── Text ─────────────────────────────────────────────────────────────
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
