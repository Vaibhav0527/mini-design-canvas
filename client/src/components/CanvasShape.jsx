import { useEffect, useState } from 'react';
import { Rect, Circle, Text, Star, Line, Image as KonvaImage } from 'react-konva';

/**
 * Loads an HTMLImageElement from element.src and renders it inside Konva.
 */
function CanvasImageShape({ element, commonProps }) {
  const [imageObj, setImageObj] = useState(null);

  useEffect(() => {
    if (!element.src) return;
    let cancelled = false;
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) setImageObj(img);
    };
    img.src = element.src;
    return () => {
      cancelled = true;
    };
  }, [element.src]);

  return (
    <KonvaImage
      {...commonProps}
      fill={undefined}
      image={imageObj}
      width={element.width || 200}
      height={element.height || 150}
      cornerRadius={element.cornerRadius || 0}
    />
  );
}

/**
 * Renders any element type: rect, circle, text, star, triangle, pencil, line, image.
 * Normalizes Konva Transformer drag/resize/rotate events back to true pixel state.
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
    onClick: (e) => {
      e.cancelBubble = true;
      onSelect(element.id);
    },
    onTap: (e) => {
      e.cancelBubble = true;
      onSelect(element.id);
    },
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

      if (element.type === 'rect' || element.type === 'image') {
        updates.width = Math.max(10, Math.round((element.width || node.width()) * scaleX));
        updates.height = Math.max(10, Math.round((element.height || node.height()) * scaleY));
      } else if (element.type === 'circle') {
        // Use whichever axis changed most so side handles shrink and grow cleanly
        const dominantScale =
          Math.abs(scaleX - 1) >= Math.abs(scaleY - 1) ? scaleX : scaleY;
        updates.radius = Math.max(10, Math.round((element.radius || 50) * dominantScale));
      } else if (element.type === 'star') {
        const dominantScale =
          Math.abs(scaleX - 1) >= Math.abs(scaleY - 1) ? scaleX : scaleY;
        updates.outerRadius = Math.max(15, Math.round((element.outerRadius || 60) * dominantScale));
        updates.innerRadius = Math.max(5, Math.round((element.innerRadius || 30) * dominantScale));
      } else if (element.type === 'triangle') {
        updates.width = Math.max(10, Math.round((element.width || 120) * scaleX));
        updates.height = Math.max(10, Math.round((element.height || 100) * scaleY));
      } else if (element.type === 'text') {
        updates.width = Math.max(40, Math.round((element.width || node.width()) * scaleX));
        // Side-handle drags only adjust wrapping width without stretching font size
        if (Math.abs(scaleY - 1) > 0.01) {
          updates.fontSize = Math.max(
            8,
            Math.min(200, Math.round((element.fontSize || 24) * scaleY))
          );
        }
      } else if (element.type === 'pencil' || element.type === 'line') {
        updates.points = (element.points || []).map((v, i) =>
          Math.round(i % 2 === 0 ? v * scaleX : v * scaleY)
        );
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
    const w = element.width || 120;
    const h = element.height || 100;
    return (
      <Line
        {...commonProps}
        points={[w / 2, 0, w, h, 0, h]}
        closed={true}
      />
    );
  }

  if (element.type === 'image') {
    return <CanvasImageShape element={element} commonProps={commonProps} />;
  }

  if (element.type === 'pencil') {
    return (
      <Line
        {...commonProps}
        points={element.points || []}
        stroke={element.stroke || element.fill || '#0f172a'}
        strokeWidth={element.strokeWidth || 2}
        fill={undefined}
        tension={0.4}
        lineCap="round"
        lineJoin="round"
        hitStrokeWidth={12}
      />
    );
  }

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
