import { useEffect, useState } from 'react';
import { Rect, Circle, Text, Star, Line, Group, Image as KonvaImage } from 'react-konva';
import { getSparkleParticles, getSprayParticles } from '../utils/brushHelper.js';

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
function CanvasShape({ element, activeTool, onChange, onDragStart, onDragEnd, registerRef }) {
  const isDrawingTool =
    activeTool === 'pencil' ||
    activeTool === 'line' ||
    activeTool === 'rect' ||
    activeTool === 'circle' ||
    activeTool === 'triangle' ||
    activeTool === 'star';
  const fillValue = element.fill ? element.fill : (element.type === 'text' ? '#0f172a' : undefined);

  const commonProps = {
    id: element.id,
    x: element.x,
    y: element.y,
    rotation: element.rotation || 0,
    fill: fillValue,
    stroke: element.stroke || undefined,
    strokeWidth: element.strokeWidth || 0,
    opacity: element.opacity !== undefined ? element.opacity : 1,
    draggable: activeTool === 'select',
    listening: !isDrawingTool,
    onDragStart,
    onDragEnd,
    onTransformEnd: (e) => {
      const node = e.target;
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

      onChange(element.id, updates);
    },
    ref: (node) => registerRef(element.id, node),
  };

  if (element.type === 'rect') {
    const w = element.width || 120;
    const h = element.height || 80;
    const cr = element.cornerRadius || 0;
    return (
      <Rect
        {...commonProps}
        width={w}
        height={h}
        cornerRadius={cr}
        hitFunc={(ctx, shape) => {
          ctx.beginPath();
          if (cr > 0 && typeof ctx.roundRect === 'function') {
            ctx.roundRect(0, 0, w, h, cr);
          } else {
            ctx.rect(0, 0, w, h);
          }
          ctx.closePath();
          ctx.fill();
          ctx.fillStrokeShape(shape);
        }}
      />
    );
  }

  if (element.type === 'circle') {
    const r = element.radius || 50;
    return (
      <Circle
        {...commonProps}
        radius={r}
        hitFunc={(ctx, shape) => {
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2, false);
          ctx.closePath();
          ctx.fill();
          ctx.fillStrokeShape(shape);
        }}
      />
    );
  }

  if (element.type === 'star') {
    return (
      <Star
        {...commonProps}
        numPoints={element.numPoints || 5}
        innerRadius={element.innerRadius || 30}
        outerRadius={element.outerRadius || 60}
        hitFunc={(ctx, shape) => {
          if (typeof shape._sceneFunc === 'function') {
            shape._sceneFunc(ctx);
          }
          ctx.fill();
          ctx.fillStrokeShape(shape);
        }}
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
        hitFunc={(ctx, shape) => {
          ctx.beginPath();
          ctx.moveTo(w / 2, 0);
          ctx.lineTo(w, h);
          ctx.lineTo(0, h);
          ctx.closePath();
          ctx.fill();
          ctx.fillStrokeShape(shape);
        }}
      />
    );
  }

  if (element.type === 'image') {
    return <CanvasImageShape element={element} commonProps={commonProps} />;
  }

  if (element.type === 'pencil') {
    const strokeType = element.strokeType || 'normal';
    const mainStroke = element.stroke || '#0f172a';
    const baseWidth = element.strokeWidth || 3;
    const pts = element.points || [];

    if (strokeType === 'sparkle') {
      const charCode = element.id ? element.id.charCodeAt(element.id.length - 1) : 42;
      const sparkles = getSparkleParticles(pts, baseWidth, mainStroke, charCode);
      return (
        <Group {...commonProps}>
          <Line
            points={pts}
            stroke={mainStroke}
            strokeWidth={Math.max(1, baseWidth * 0.4)}
            opacity={0.45}
            tension={0.4}
            lineCap="round"
            lineJoin="round"
            hitStrokeWidth={Math.max(24, baseWidth * 3)}
          />
          {sparkles.map((sp) => (
            <Star
              key={sp.id}
              x={sp.x}
              y={sp.y}
              numPoints={4}
              innerRadius={sp.innerRadius}
              outerRadius={sp.outerRadius}
              fill={sp.fill}
              rotation={sp.rotation}
              listening={false}
            />
          ))}
        </Group>
      );
    }

    if (strokeType === 'spray') {
      const charCode = element.id ? element.id.charCodeAt(element.id.length - 1) : 77;
      const droplets = getSprayParticles(pts, baseWidth, mainStroke, charCode);
      return (
        <Group {...commonProps}>
          <Line
            points={pts}
            stroke={mainStroke}
            strokeWidth={1}
            opacity={0.15}
            tension={0.4}
            lineCap="round"
            hitStrokeWidth={Math.max(24, baseWidth * 3)}
          />
          {droplets.map((dp) => (
            <Circle
              key={dp.id}
              x={dp.x}
              y={dp.y}
              radius={dp.radius}
              fill={dp.fill}
              opacity={dp.opacity}
              listening={false}
            />
          ))}
        </Group>
      );
    }

    if (strokeType === 'neon') {
      return (
        <Group {...commonProps}>
          <Line
            points={pts}
            stroke={mainStroke}
            strokeWidth={baseWidth * 2.8}
            opacity={0.65}
            shadowColor={mainStroke}
            shadowBlur={16}
            shadowOpacity={1}
            tension={0.4}
            lineCap="round"
            lineJoin="round"
            hitStrokeWidth={Math.max(24, baseWidth * 3)}
          />
          <Line
            points={pts}
            stroke="#ffffff"
            strokeWidth={Math.max(1, baseWidth * 0.6)}
            opacity={0.95}
            tension={0.4}
            lineCap="round"
            lineJoin="round"
            listening={false}
          />
        </Group>
      );
    }

    if (strokeType === 'highlighter') {
      return (
        <Line
          {...commonProps}
          points={pts}
          stroke={mainStroke}
          strokeWidth={baseWidth * 2.6}
          opacity={(element.opacity !== undefined ? element.opacity : 1) * 0.45}
          lineCap="square"
          lineJoin="miter"
          tension={0.2}
          hitStrokeWidth={Math.max(24, baseWidth * 3)}
        />
      );
    }

    if (strokeType === 'dashed') {
      return (
        <Line
          {...commonProps}
          points={pts}
          stroke={mainStroke}
          strokeWidth={baseWidth}
          dash={[12, 8]}
          tension={0.3}
          lineCap="round"
          lineJoin="round"
          hitStrokeWidth={Math.max(24, baseWidth * 2)}
        />
      );
    }

    if (strokeType === 'dotted') {
      return (
        <Line
          {...commonProps}
          points={pts}
          stroke={mainStroke}
          strokeWidth={baseWidth}
          dash={[1, 8]}
          tension={0.3}
          lineCap="round"
          lineJoin="round"
          hitStrokeWidth={Math.max(24, baseWidth * 2)}
        />
      );
    }

    if (strokeType === 'calligraphy') {
      const offsetPts = pts.map((val, idx) => (idx % 2 === 0 ? val + 2.5 : val - 2.5));
      return (
        <Group {...commonProps}>
          <Line
            points={pts}
            stroke={mainStroke}
            strokeWidth={baseWidth}
            tension={0.3}
            lineCap="square"
            hitStrokeWidth={Math.max(24, baseWidth * 2)}
          />
          <Line
            points={offsetPts}
            stroke={mainStroke}
            strokeWidth={baseWidth}
            opacity={0.85}
            tension={0.3}
            lineCap="square"
            listening={false}
          />
        </Group>
      );
    }

    return (
      <Line
        {...commonProps}
        points={pts}
        stroke={mainStroke}
        strokeWidth={baseWidth}
        fill={element.fill || undefined}
        closed={Boolean(element.fill)}
        tension={0.4}
        lineCap="round"
        lineJoin="round"
        hitStrokeWidth={Math.max(24, baseWidth * 2)}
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
        hitStrokeWidth={24}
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
