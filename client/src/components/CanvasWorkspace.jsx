import { useLayoutEffect, useRef, useState } from 'react';
import { Stage, Layer, Rect, Circle, Line, Star, Group, Transformer } from 'react-konva';
import { Minus, Plus } from 'lucide-react';
import CanvasShape from './CanvasShape.jsx';
import PencilOptionsBar from './PencilOptionsBar.jsx';
import { getSparkleParticles, getSprayParticles } from '../utils/brushHelper.js';
import { boundsIntersect } from '../utils/boundsHelper.js';
import { finishShapeTransform } from '../utils/shapeTransform.js';

export const STAGE_WIDTH = 820;
export const STAGE_HEIGHT = 520;
const MARQUEE_THRESHOLD = 4;

const TOOL_CURSOR = {
  select: 'default',
  pencil: 'crosshair',
  line: 'crosshair',
  rect: 'crosshair',
  circle: 'crosshair',
  triangle: 'crosshair',
  star: 'crosshair',
  bucket: 'copy',
};

/**
 * Central React Konva artboard supporting:
 * - Marquee area drag selection with multi-element bounding box
 * - Interactive MS Paint shape drawing with Shift key 1:1 aspect ratio constraint
 * - Freehand pencil drawing with multiple brush styles (Sparkle, Neon, Marker, etc.)
 * - Konva Transformer resizing, rotating, and synchronized multi-element dragging
 */
function CanvasWorkspace({
  elements,
  selectedId,
  selectedIds = [],
  onSelectElement,
  onSelectMultiple,
  onUpdateElement,
  onUpdateMultipleElements,
  onFinishDraw,
  onFinishCreateElement,
  onImportImage,
  onFillShape,
  activeTool,
  stageRef,
  shapeStyle = 'solid',
  bucketColor = '#3b82f6',
  pencilBrush = 'normal',
  pencilWidth = 3,
  pencilColor = '#0f172a',
  onChangePencilBrush,
  onChangePencilWidth,
  onChangePencilColor,
}) {
  const [zoom, setZoom] = useState(1);
  const [isDragOver, setIsDragOver] = useState(false);

  // Marquee selection state
  const marqueeRef = useRef(null);
  const marqueeRectRef = useRef(null);

  // Interactive MS Paint shape drawing state
  const [previewShape, setPreviewShape] = useState(null);
  const shapeDrawRef = useRef(null);

  // Pencil / Line drawing state
  const isDrawingRef = useRef(false);
  const drawPointsRef = useRef([]);
  const [previewPoints, setPreviewPoints] = useState(null);
  const drawingPointer = useRef(null);

  // Transformer & Shape references
  const transformerRef = useRef(null);
  const shapeRefs = useRef({});

  const movingNodesRef = useRef(null);
  const selection = selectedIds.length > 0 ? selectedIds : selectedId ? [selectedId] : [];
  // Keep a ref of the current selection so drag handlers always see fresh state.
  const selectionRef = useRef(selection);
  selectionRef.current = selection;

  function registerShapeRef(id, node) {
    if (node) shapeRefs.current[id] = node;
    else delete shapeRefs.current[id];
  }

  // Bind Transformer to all selected nodes (single or multi-selection)
  useLayoutEffect(() => {
    const tr = transformerRef.current;
    if (!tr) return;
    const nodes = activeTool === 'select'
      ? selection.map((id) => shapeRefs.current[id]).filter(Boolean)
      : [];

    tr.nodes(nodes);
    tr.getLayer()?.batchDraw();
  }, [activeTool, selectedId, selectedIds, elements]);

  // Set appropriate canvas cursor for active tool
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (stage) {
      stage.container().style.cursor = TOOL_CURSOR[activeTool] || 'default';
    }
    if (activeTool !== 'select') clearMarquee();
  }, [activeTool]);

  useLayoutEffect(() => () => marqueeRef.current?.controller.abort(), []);

  // Convert client pointer position to unscaled stage coordinates
  function getStagePos() {
    const stage = stageRef.current;
    if (!stage) return { x: 0, y: 0 };
    const transform = stage.getAbsoluteTransform().copy().invert();
    const pos = stage.getPointerPosition();
    if (!pos) return { x: 0, y: 0 };
    const stagePos = transform.point(pos);
    return {
      x: Math.round(stagePos.x),
      y: Math.round(stagePos.y),
    };
  }

  function handleShapeDragStart(e) {
    if (movingNodesRef.current) return;
    const tr = transformerRef.current;
    // Use transformer nodes if this shape is part of the selection; otherwise
    // fall back to just the dragged shape (e.g. when dragging a freshly selected
    // shape before the transformer layout effect has re-fired).
    const trNodes = tr?.nodes() || [];
    movingNodesRef.current = trNodes.includes(e.target) ? trNodes : [e.target];
    // If we started dragging a shape that's now selected but the transformer
    // hasn't caught up yet, force-select it so position commits work correctly.
    const draggedId = e.target.id();
    if (draggedId && !selection.includes(draggedId)) {
      onSelectElement(draggedId);
    }
    stageRef.current.container().style.cursor = 'grabbing';
  }

  function handleShapeDragEnd(e) {
    const nodes = movingNodesRef.current;
    if (!nodes) return;
    movingNodesRef.current = null;
    stageRef.current.container().style.cursor = TOOL_CURSOR.select;

    const updates = {};
    for (const node of nodes) {
      const element = elements.find((item) => item.id === node.id());
      if (!element) continue;
      const position = e.evt?.type === 'touchcancel'
        ? { x: element.x, y: element.y }
        : { x: Math.round(node.x()), y: Math.round(node.y()) };
      node.position(position);
      if (position.x !== element.x || position.y !== element.y) {
        updates[element.id] = position;
      }
    }
    if (Object.keys(updates).length > 0) onUpdateMultipleElements(updates);
  }

  function handleTransformEnd() {
    const updates = {};
    for (const node of transformerRef.current.nodes()) {
      const element = elements.find(item => item.id === node.id());
      if (element) updates[element.id] = finishShapeTransform(element, node);
    }
    if (Object.keys(updates).length) onUpdateMultipleElements(updates);
  }

  function handleStageClick(e) {
    if (activeTool !== 'bucket') return;

    const shapeId = getElementId(e.target);
    if (shapeId) onFillShape?.(shapeId);
  }

  function getElementId(node) {
    for (let current = node; current; current = current.getParent()) {
      const id = current.id();
      if (id && shapeRefs.current[id] === current) return id;
    }
    return null;
  }

  function clearMarquee() {
    const marquee = marqueeRef.current;
    if (!marquee) return;
    marqueeRef.current = null;
    marquee.controller.abort();
    marqueeRectRef.current.hide();
    stageRef.current.container().style.cursor = TOOL_CURSOR[activeTool];
  }

  function handleSelectionPointerDown(e) {
    const { evt, target } = e;
    if (activeTool !== 'select' || !evt.isPrimary || evt.button !== 0) return;

    const stage = stageRef.current;
    let id = getElementId(target);
    // The Transformer can receive presses in the gaps between selected objects.
    const shiftOnSelection = evt.shiftKey &&
      target.getParent() === transformerRef.current && target.name() === 'back';
    if (shiftOnSelection) {
      evt.preventDefault();
      id = target.getLayer().getAllIntersections(stage.getPointerPosition())
        .reverse()
        .map(getElementId)
        .find(Boolean);
    }
    if (id) {
      if (evt.shiftKey) {
        evt.preventDefault();
        onSelectMultiple(selection.includes(id)
          ? selection.filter((selected) => selected !== id)
          : [...selection, id]);
      } else if (!selection.includes(id)) {
        onSelectElement(id);
      }
      return;
    }
    if (!shiftOnSelection && target !== stage && target.name() !== 'artboard-bg') return;

    const start = stage.getRelativePointerPosition();
    clearMarquee();
    const controller = new AbortController();
    marqueeRef.current = { start, pointerId: evt.pointerId, controller };

    // Follow the gesture across the editor even when it leaves the artboard.
    const options = { capture: true, signal: controller.signal };
    window.addEventListener('pointermove', handleSelectionPointerMove, options);
    window.addEventListener('pointerup', handleSelectionPointerUp, options);
    window.addEventListener('pointercancel', (event) => {
      if (event.pointerId === evt.pointerId) clearMarquee();
    }, options);
    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') clearMarquee();
    }, options);
    window.addEventListener('blur', clearMarquee, options);
  }

  function getMarqueeBox() {
    const { start } = marqueeRef.current;
    const end = stageRef.current.getRelativePointerPosition();
    const width = Math.abs(end.x - start.x);
    const height = Math.abs(end.y - start.y);
    if (Math.max(width, height) * zoom < MARQUEE_THRESHOLD) return null;
    return { x: Math.min(start.x, end.x), y: Math.min(start.y, end.y), width, height };
  }

  function handleSelectionPointerMove(evt) {
    if (marqueeRef.current?.pointerId !== evt.pointerId) return;
    if (evt.buttons === 0) {
      clearMarquee();
      return;
    }
    stageRef.current.setPointersPositions(evt);
    const box = getMarqueeBox();
    const rect = marqueeRectRef.current;
    if (box) rect.setAttrs(box);
    rect.visible(Boolean(box));
    stageRef.current.container().style.cursor = box ? 'crosshair' : TOOL_CURSOR.select;
  }

  function handleSelectionPointerUp(evt) {
    if (marqueeRef.current?.pointerId !== evt.pointerId) return;
    const stage = stageRef.current;
    stage.setPointersPositions(evt);
    const box = getMarqueeBox();
    clearMarquee();
    if (!box) {
      if (!evt.shiftKey) onSelectMultiple([]);
      return;
    }

    const marqueeBounds = { minX: box.x, minY: box.y, maxX: box.x + box.width, maxY: box.y + box.height };
    const matchingIds = elements.filter(({ id }) => {
      const node = shapeRefs.current[id];
      if (!node) return false;
      const { x, y, width, height } = node.getClientRect({ relativeTo: stage, skipShadow: true });
      return boundsIntersect(marqueeBounds, { minX: x, minY: y, maxX: x + width, maxY: y + height });
    }).map(({ id }) => id);

    onSelectMultiple(evt.shiftKey ? [...new Set([...selection, ...matchingIds])] : matchingIds);
  }

  function handlePointerDown(e) {
    if (activeTool === 'select') return handleSelectionPointerDown(e);
    if (activeTool === 'bucket' || !e.evt.isPrimary || e.evt.button !== 0) return;
    drawingPointer.current = e.evt.pointerId;
    // Keep receiving the final position when the pointer leaves the artboard.
    stageRef.current.content.setPointerCapture(e.evt.pointerId);
    const { x, y } = getStagePos();
    const isShift = Boolean(e.evt?.shiftKey);

    // 1. MS Paint Shape Drawing mode (Rect, Circle, Triangle, Star)
    const isShapeTool =
      activeTool === 'rect' ||
      activeTool === 'circle' ||
      activeTool === 'triangle' ||
      activeTool === 'star';

    if (isShapeTool) {
      shapeDrawRef.current = {
        type: activeTool,
        startX: x,
        startY: y,
        currentX: x,
        currentY: y,
        shiftKey: isShift,
      };
      setPreviewShape({ ...shapeDrawRef.current });
      return;
    }

    // 2. Freehand Pencil / Line Drawing mode
    if (activeTool === 'pencil' || activeTool === 'line') {
      isDrawingRef.current = true;
      drawPointsRef.current = [x, y];
      setPreviewPoints([x, y, x, y]);
    }
  }

  // Mouse / Touch Move: Update the drawing previews and select tool cursor.
  function handlePointerMove(e) {
    if (activeTool === 'select') {
      if (marqueeRef.current || movingNodesRef.current) return;
      const id = getElementId(e.target);
      if (id) {
        stageRef.current.container().style.cursor = selection.includes(id) ? 'move' : 'pointer';
      } else if (e.target.name() === 'back' && e.target.getParent() === transformerRef.current) {
        stageRef.current.container().style.cursor = 'move';
      } else if (e.target.getParent() !== transformerRef.current) {
        stageRef.current.container().style.cursor = TOOL_CURSOR.select;
      }
      return;
    }

    if (drawingPointer.current !== e.evt.pointerId) return;
    const { x, y } = getStagePos();
    const isShift = Boolean(e.evt?.shiftKey);

    // 1. Shape Drawing Preview
    if (shapeDrawRef.current) {
      shapeDrawRef.current.currentX = x;
      shapeDrawRef.current.currentY = y;
      shapeDrawRef.current.shiftKey = isShift;
      setPreviewShape({ ...shapeDrawRef.current });
      return;
    }

    // 2. Pencil / Line Drawing Preview
    if (isDrawingRef.current) {
      if (activeTool === 'pencil') {
        drawPointsRef.current.push(x, y);
        setPreviewPoints([...drawPointsRef.current]);
      } else if (activeTool === 'line') {
        const [sx, sy] = drawPointsRef.current;
        setPreviewPoints([sx, sy, x, y]);
      }
    }
  }

  // Mouse / Touch Up: Commit a new shape or stroke.
  function handlePointerUp(e) {
    if (drawingPointer.current !== e.evt.pointerId) return;
    drawingPointer.current = null;
    const end = getStagePos();
    const isShift = Boolean(e.evt?.shiftKey);

    // 1. Finalize MS Paint Shape Creation
    if (shapeDrawRef.current) {
      const { type, startX, startY } = shapeDrawRef.current;
      shapeDrawRef.current = null;
      setPreviewShape(null);

      let dx = end.x - startX;
      let dy = end.y - startY;

      if (isShift) {
        const size = Math.max(Math.abs(dx), Math.abs(dy));
        dx = (dx >= 0 ? 1 : -1) * size;
        dy = (dy >= 0 ? 1 : -1) * size;
      }

      const id = `el_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const isHollow = shapeStyle === 'hollow';
      const color = pencilColor || '#3b82f6';
      const fill = isHollow ? '' : color;
      const stroke = isHollow ? color : '';
      const strokeWidth = isHollow ? 2 : 0;

      let newEl = null;

      // If dragged at least 5px, use exact drawn bounding box
      if (Math.abs(dx) >= 5 || Math.abs(dy) >= 5) {
        const minX = Math.min(startX, startX + dx);
        const minY = Math.min(startY, startY + dy);
        const width = Math.max(1, Math.abs(dx));
        const height = Math.max(1, Math.abs(dy));

        if (type === 'rect') {
          newEl = {
            id,
            type: 'rect',
            x: minX,
            y: minY,
            width,
            height,
            fill,
            stroke,
            strokeWidth,
            rotation: 0,
            opacity: 1,
            cornerRadius: 0,
          };
        } else if (type === 'circle') {
          const radius = Math.round(Math.max(width, height) / 2);
          const cx = Math.round(minX + width / 2);
          const cy = Math.round(minY + height / 2);
          newEl = {
            id,
            type: 'circle',
            x: cx,
            y: cy,
            radius,
            fill,
            stroke,
            strokeWidth,
            rotation: 0,
            opacity: 1,
          };
        } else if (type === 'triangle') {
          newEl = {
            id,
            type: 'triangle',
            x: minX,
            y: minY,
            width,
            height,
            fill,
            stroke,
            strokeWidth,
            rotation: 0,
            opacity: 1,
          };
        } else if (type === 'star') {
          const outerRadius = Math.round(Math.max(width, height) / 2);
          const innerRadius = Math.round(outerRadius * 0.5);
          const cx = Math.round(minX + width / 2);
          const cy = Math.round(minY + height / 2);
          newEl = {
            id,
            type: 'star',
            x: cx,
            y: cy,
            innerRadius,
            outerRadius,
            numPoints: 5,
            fill,
            stroke,
            strokeWidth,
            rotation: 0,
            opacity: 1,
          };
        }
      } else {
        // Quick single click without drag: generate a clean default shape centered at click
        if (type === 'rect') {
          newEl = {
            id,
            type: 'rect',
            x: Math.round(startX - 60),
            y: Math.round(startY - 40),
            width: 120,
            height: 80,
            fill,
            stroke,
            strokeWidth,
            rotation: 0,
            opacity: 1,
            cornerRadius: 0,
          };
        } else if (type === 'circle') {
          newEl = {
            id,
            type: 'circle',
            x: startX,
            y: startY,
            radius: 50,
            fill,
            stroke,
            strokeWidth,
            rotation: 0,
            opacity: 1,
          };
        } else if (type === 'triangle') {
          newEl = {
            id,
            type: 'triangle',
            x: Math.round(startX - 60),
            y: Math.round(startY - 50),
            width: 120,
            height: 100,
            fill,
            stroke,
            strokeWidth,
            rotation: 0,
            opacity: 1,
          };
        } else if (type === 'star') {
          newEl = {
            id,
            type: 'star',
            x: startX,
            y: startY,
            innerRadius: 25,
            outerRadius: 55,
            numPoints: 5,
            fill,
            stroke,
            strokeWidth,
            rotation: 0,
            opacity: 1,
          };
        }
      }

      if (newEl) {
        onFinishCreateElement(newEl);
      }
      return;
    }

    // 2. Finalize Freehand Drawing
    if (isDrawingRef.current) {
      isDrawingRef.current = false;
      setPreviewPoints(null);

      const pts = drawPointsRef.current;
      if (pts.length === 2 || pts.at(-2) !== end.x || pts.at(-1) !== end.y) {
        pts.push(end.x, end.y);
      }

      if (pts && pts.length >= 4) {
        const ox = pts[0];
        const oy = pts[1];
        const relPts = pts.map((v, i) => Math.round(i % 2 === 0 ? v - ox : v - oy));

        onFinishDraw({
          points: relPts,
          originX: ox,
          originY: oy,
          strokeType: activeTool === 'pencil' ? pencilBrush : 'normal',
          stroke: pencilColor,
          strokeWidth: pencilWidth,
        });
      }
      drawPointsRef.current = [];
    }
  }

  function cancelDrawing(e) {
    if (e && e.pointerId !== drawingPointer.current) return;
    drawingPointer.current = null;
    shapeDrawRef.current = null;
    isDrawingRef.current = false;
    drawPointsRef.current = [];
    setPreviewShape(null);
    setPreviewPoints(null);
  }

  useLayoutEffect(cancelDrawing, [activeTool]);

  function handleDragOver(e) {
    if (e.dataTransfer?.types?.includes('Files')) {
      e.preventDefault();
      setIsDragOver(true);
    }
  }

  function handleDragLeave() {
    setIsDragOver(false);
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onImportImage(file);
    }
  }

  const cursor = TOOL_CURSOR[activeTool] || 'default';
  const selectedPencil = activeTool === 'select' && selection.length === 1
    ? elements.find(el => el.id === selectedId && el.type === 'pencil')
    : null;

  return (
    <main
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !e.shiftKey) {
          onSelectMultiple?.([]);
        }
      }}
      onPointerCancel={cancelDrawing}
      onLostPointerCapture={cancelDrawing}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="flex-1 canvas-dot-grid overflow-auto flex items-center justify-center p-6 relative select-none"
      style={{ cursor }}
    >
      {/* Floating Pencil Options Bar when Pencil is active or selected */}
      {(activeTool === 'pencil' || selectedPencil) && (
        <PencilOptionsBar
          brushType={selectedPencil ? selectedPencil.strokeType || 'normal' : pencilBrush}
          onChangeBrushType={selectedPencil ? strokeType => onUpdateElement(selectedId, { strokeType }) : onChangePencilBrush}
          strokeWidth={selectedPencil ? selectedPencil.strokeWidth ?? 3 : pencilWidth}
          onChangeStrokeWidth={selectedPencil ? strokeWidth => onUpdateElement(selectedId, { strokeWidth }) : onChangePencilWidth}
          strokeColor={selectedPencil ? selectedPencil.stroke || '#0f172a' : pencilColor}
          onChangeStrokeColor={selectedPencil ? stroke => onUpdateElement(selectedId, { stroke }) : onChangePencilColor}
        />
      )}

      {/* Artboard Container */}
      <div
        className={`bg-white border shadow-md rounded-sm shrink-0 transition-[border-color,box-shadow] duration-150 ${
          isDragOver ? 'border-blue-500 ring-2 ring-blue-300' : 'border-slate-200'
        }`}
        style={{
          width: Math.round(STAGE_WIDTH * zoom),
          height: Math.round(STAGE_HEIGHT * zoom),
          touchAction: 'none',
        }}
      >
        <Stage
          ref={stageRef}
          width={STAGE_WIDTH * zoom}
          height={STAGE_HEIGHT * zoom}
          scaleX={zoom}
          scaleY={zoom}
          onClick={handleStageClick}
          onTap={handleStageClick}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
        >
          <Layer>
            <Rect
              name="artboard-bg"
              x={0}
              y={0}
              width={STAGE_WIDTH}
              height={STAGE_HEIGHT}
              fill="#ffffff"
            />

            {elements.map((element) => (
              <CanvasShape
                key={element.id}
                element={element}
                activeTool={activeTool}
                onDragStart={handleShapeDragStart}
                onDragEnd={handleShapeDragEnd}
                registerRef={registerShapeRef}
              />
            ))}

            <Transformer
              ref={transformerRef}
              onTransformEnd={handleTransformEnd}
              rotateEnabled={true}
              flipEnabled={false}
              shouldOverdrawWholeArea={selection.length > 0}
              borderStroke="#2563eb"
              borderStrokeWidth={1.5}
              anchorStroke="#2563eb"
              anchorFill="#ffffff"
              anchorSize={8}
              anchorCornerRadius={2}
              padding={3}
              keepRatio={false}
              ignoreStroke={true}
              enabledAnchors={[
                'top-left',
                'top-center',
                'top-right',
                'middle-right',
                'middle-left',
                'bottom-left',
                'bottom-center',
                'bottom-right',
              ]}
              boundBoxFunc={(oldBox, newBox) => {
                if (
                  (newBox.width < 10 && oldBox.width >= 10) ||
                  (newBox.height < 10 && oldBox.height >= 10)
                ) {
                  return oldBox;
                }
                if (newBox.width < 2 && newBox.height < 2) {
                  return oldBox;
                }
                return newBox;
              }}
            />
          </Layer>

          {/* Overlay Layer for Marquee selection, interactive shape preview & pencil strokes */}
          <Layer listening={false}>
            {/* Live Marquee Drag-Selection Box */}
            <Rect
              ref={marqueeRectRef}
              visible={false}
              fill="rgba(37, 99, 235, 0.12)"
              stroke="#2563eb"
              strokeScaleEnabled={false}
              dash={[4, 4]}
            />

            {/* Live MS Paint Shape Drag Preview */}
            {previewShape && (
              <Group>
                {(() => {
                  const { type, startX, startY, currentX, currentY, shiftKey } = previewShape;
                  let dx = currentX - startX;
                  let dy = currentY - startY;
                  if (shiftKey) {
                    const size = Math.max(Math.abs(dx), Math.abs(dy));
                    dx = (dx >= 0 ? 1 : -1) * size;
                    dy = (dy >= 0 ? 1 : -1) * size;
                  }
                  const minX = Math.min(startX, startX + dx);
                  const minY = Math.min(startY, startY + dy);
                  const width = Math.abs(dx);
                  const height = Math.abs(dy);
                  const isHollow = shapeStyle === 'hollow';
                  const previewFill = isHollow ? undefined : (pencilColor || '#3b82f6');
                  const previewStroke = isHollow ? (pencilColor || '#3b82f6') : '#2563eb';
                  const previewStrokeWidth = isHollow ? 2 : 1;

                  if (type === 'rect') {
                    return (
                      <Rect
                        x={minX}
                        y={minY}
                        width={width}
                        height={height}
                        fill={previewFill}
                        stroke={previewStroke}
                        strokeWidth={previewStrokeWidth}
                        opacity={0.75}
                        dash={isHollow ? undefined : [4, 4]}
                      />
                    );
                  }
                  if (type === 'circle') {
                    const radius = Math.round(Math.max(width, height) / 2);
                    const cx = Math.round(minX + width / 2);
                    const cy = Math.round(minY + height / 2);
                    return (
                      <Circle
                        x={cx}
                        y={cy}
                        radius={radius}
                        fill={previewFill}
                        stroke={previewStroke}
                        strokeWidth={previewStrokeWidth}
                        opacity={0.75}
                        dash={isHollow ? undefined : [4, 4]}
                      />
                    );
                  }
                  if (type === 'triangle') {
                    return (
                      <Line
                        points={[width / 2, 0, width, height, 0, height]}
                        x={minX}
                        y={minY}
                        closed={true}
                        fill={previewFill}
                        stroke={previewStroke}
                        strokeWidth={previewStrokeWidth}
                        opacity={0.75}
                      />
                    );
                  }
                  if (type === 'star') {
                    const outerRadius = Math.round(Math.max(width, height) / 2);
                    const innerRadius = Math.round(outerRadius * 0.5);
                    const cx = Math.round(minX + width / 2);
                    const cy = Math.round(minY + height / 2);
                    return (
                      <Star
                        x={cx}
                        y={cy}
                        numPoints={5}
                        innerRadius={innerRadius}
                        outerRadius={outerRadius}
                        fill={previewFill}
                        stroke={previewStroke}
                        strokeWidth={previewStrokeWidth}
                        opacity={0.75}
                      />
                    );
                  }
                  return null;
                })()}
              </Group>
            )}

            {/* Live Freehand Pencil & Line Preview */}
            {previewPoints && (
              <Group>
                {activeTool === 'pencil' && pencilBrush === 'sparkle' ? (
                  <>
                    <Line
                      points={previewPoints}
                      stroke={pencilColor}
                      strokeWidth={Math.max(1, pencilWidth * 0.4)}
                      opacity={0.5}
                      tension={0.4}
                      lineCap="round"
                    />
                    {getSparkleParticles(previewPoints, pencilWidth, pencilColor, 123).map((sp) => (
                      <Star
                        key={sp.id}
                        x={sp.x}
                        y={sp.y}
                        numPoints={4}
                        innerRadius={sp.innerRadius}
                        outerRadius={sp.outerRadius}
                        fill={sp.fill}
                        rotation={sp.rotation}
                      />
                    ))}
                  </>
                ) : activeTool === 'pencil' && pencilBrush === 'neon' ? (
                  <>
                    <Line
                      points={previewPoints}
                      stroke={pencilColor}
                      strokeWidth={pencilWidth * 2.8}
                      opacity={0.7}
                      shadowColor={pencilColor}
                      shadowBlur={16}
                      shadowOpacity={1}
                      tension={0.4}
                      lineCap="round"
                    />
                    <Line
                      points={previewPoints}
                      stroke="#ffffff"
                      strokeWidth={Math.max(1, pencilWidth * 0.6)}
                      opacity={0.95}
                      tension={0.4}
                      lineCap="round"
                    />
                  </>
                ) : activeTool === 'pencil' && pencilBrush === 'highlighter' ? (
                  <Line
                    points={previewPoints}
                    stroke={pencilColor}
                    strokeWidth={pencilWidth * 2.6}
                    opacity={0.45}
                    lineCap="square"
                    tension={0.2}
                  />
                ) : activeTool === 'pencil' && pencilBrush === 'spray' ? (
                  <>
                    <Line
                      points={previewPoints}
                      stroke={pencilColor}
                      strokeWidth={1}
                      opacity={0.2}
                      tension={0.4}
                    />
                    {getSprayParticles(previewPoints, pencilWidth, pencilColor, 123).map((dp) => (
                      <Circle
                        key={dp.id}
                        x={dp.x}
                        y={dp.y}
                        radius={dp.radius}
                        fill={dp.fill}
                        opacity={dp.opacity}
                      />
                    ))}
                  </>
                ) : (
                  <Line
                    points={previewPoints}
                    stroke={activeTool === 'line' ? '#2563eb' : pencilColor}
                    strokeWidth={activeTool === 'line' ? 2 : pencilWidth}
                    tension={activeTool === 'pencil' ? 0.4 : 0}
                    lineCap="round"
                    lineJoin="round"
                    dash={
                      activeTool === 'line'
                        ? [6, 4]
                        : pencilBrush === 'dashed'
                        ? [12, 8]
                        : pencilBrush === 'dotted'
                        ? [1, 8]
                        : undefined
                    }
                  />
                )}
              </Group>
            )}
          </Layer>
        </Stage>
      </div>

      {/* Zoom control pill */}
      <div className="fixed bottom-4 left-20 z-30 inline-flex items-center bg-white border border-slate-200 rounded-md shadow-sm text-xs font-medium text-slate-700">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
          title="Zoom out"
          className="p-1.5 hover:bg-slate-50 border-r border-slate-200"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom(1)}
          title="Reset to 100%"
          className="px-2.5 py-1 tabular-nums hover:bg-slate-50"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
          title="Zoom in"
          className="p-1.5 hover:bg-slate-50 border-l border-slate-200"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Active tool hint bar at bottom */}
      {(activeTool !== 'select' || (selectedIds && selectedIds.length > 1)) && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-2 px-3.5 py-1.5 bg-slate-900/90 text-white text-xs rounded-full shadow-md font-medium select-none pointer-events-none">
          {activeTool === 'bucket' && (
            <span
              className="w-3 h-3 rounded-full border border-white shrink-0"
              style={{ backgroundColor: bucketColor }}
            />
          )}
          <span>
            {activeTool === 'rect'
              ? 'Draw Rectangle — Click & drag on canvas. Hold Shift for 1:1 Square!'
              : activeTool === 'circle'
              ? 'Draw Circle — Click & drag on canvas. Hold Shift for 1:1 Circle!'
              : activeTool === 'triangle'
              ? 'Draw Triangle — Click & drag on canvas. Hold Shift for Equilateral!'
              : activeTool === 'star'
              ? 'Draw Star — Click & drag on canvas. Hold Shift for Symmetric Star!'
              : activeTool === 'pencil'
              ? `Pencil (${pencilBrush}) — Draw freely with selected brush & color`
              : activeTool === 'line'
              ? 'Line mode — Click & drag to draw straight lines'
              : activeTool === 'bucket'
              ? 'Paint Bucket — Click any shape to fill it with color'
              : `${selectedIds.length} objects selected — Drag handles to transform together`}
          </span>
        </div>
      )}
    </main>
  );
}

export default CanvasWorkspace;
