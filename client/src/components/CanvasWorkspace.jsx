import { useLayoutEffect, useRef, useState } from 'react';
import { Stage, Layer, Rect, Line, Transformer } from 'react-konva';
import { Minus, Plus } from 'lucide-react';
import CanvasShape from './CanvasShape.jsx';

export const STAGE_WIDTH = 820;
export const STAGE_HEIGHT = 520;

// Cursor style per tool
const TOOL_CURSOR = {
  select:   'default',
  pencil:   'crosshair',
  line:     'crosshair',
};

/**
 * Central Konva artboard.
 *
 * New props:
 *  - activeTool: 'select' | 'pencil' | 'line'
 *  - onFinishDraw(element): called when user finishes drawing a pencil/line stroke
 */
function CanvasWorkspace({
  elements,
  selectedId,
  onSelectElement,
  onUpdateElement,
  onFinishDraw,
  activeTool,
  stageRef,
}) {
  const [zoom, setZoom] = useState(1);

  // --- Transformer fix: useLayoutEffect ensures refs are fresh after render ---
  const transformerRef = useRef(null);
  const shapeRefs = useRef({});

  function registerShapeRef(id, node) {
    if (node) shapeRefs.current[id] = node;
    else delete shapeRefs.current[id];
  }

  useLayoutEffect(() => {
    const tr = transformerRef.current;
    if (!tr) return;
    const node = selectedId ? shapeRefs.current[selectedId] : null;
    // Only attach if it's not a pencil/line (Lines can't be transformed easily)
    const el = elements.find((e) => e.id === selectedId);
    const isDrawing = el && (el.type === 'pencil' || el.type === 'line');
    if (node && !isDrawing) {
      tr.nodes([node]);
    } else {
      tr.nodes([]);
    }
    tr.getLayer()?.batchDraw();
  }, [selectedId, elements]);

  // --- Drawing state (pencil / line) ---
  const isDrawingRef   = useRef(false);
  const drawPointsRef  = useRef([]);
  const [previewPoints, setPreviewPoints] = useState(null); // live preview

  function getStagePos(e) {
    const stage = stageRef.current;
    if (!stage) return { x: 0, y: 0 };
    const pos = stage.getPointerPosition();
    return { x: Math.round(pos.x / zoom), y: Math.round(pos.y / zoom) };
  }

  function handleMouseDown(e) {
    const isDrawTool = activeTool === 'pencil' || activeTool === 'line';

    if (!isDrawTool) {
      // Select mode: deselect on empty click
      const clickedEmpty =
        e.target === e.target.getStage() || e.target.name() === 'artboard-bg';
      if (clickedEmpty) onSelectElement(null);
      return;
    }

    // Start drawing
    const { x, y } = getStagePos(e);
    isDrawingRef.current = true;
    drawPointsRef.current = [x, y];
    setPreviewPoints([x, y, x, y]); // need at least 2 points for Line
  }

  function handleMouseMove(e) {
    if (!isDrawingRef.current) return;
    const { x, y } = getStagePos(e);

    if (activeTool === 'pencil') {
      // Append point to freehand path
      drawPointsRef.current = [...drawPointsRef.current, x, y];
      setPreviewPoints([...drawPointsRef.current]);
    } else if (activeTool === 'line') {
      // Straight line: only update end point
      const [sx, sy] = drawPointsRef.current;
      setPreviewPoints([sx, sy, x, y]);
    }
  }

  function handleMouseUp() {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    setPreviewPoints(null);

    const pts = activeTool === 'line'
      ? previewPoints || drawPointsRef.current
      : drawPointsRef.current;

    if (pts && pts.length >= 4) {
      // Convert to relative coords (origin = first point)
      const ox = pts[0];
      const oy = pts[1];
      const relPts = pts.map((v, i) => Math.round(i % 2 === 0 ? v - ox : v - oy));

      onFinishDraw({
        points: relPts,
        originX: ox,
        originY: oy,
      });
    }
    drawPointsRef.current = [];
  }

  const cursor = TOOL_CURSOR[activeTool] || 'default';

  return (
    <main
      className="flex-1 canvas-dot-grid overflow-auto flex items-center justify-center p-6 relative"
      style={{ cursor }}
    >
      <div
        style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
        className="bg-white border border-slate-200 shadow-sm rounded-sm shrink-0 transition-transform duration-150"
      >
        <Stage
          ref={stageRef}
          width={STAGE_WIDTH}
          height={STAGE_HEIGHT}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onTouchStart={handleMouseDown}
          onTouchMove={handleMouseMove}
          onTouchEnd={handleMouseUp}
        >
          {/* Layer 1: Artboard background + persisted elements */}
          <Layer>
            <Rect
              name="artboard-bg"
              x={0} y={0}
              width={STAGE_WIDTH}
              height={STAGE_HEIGHT}
              fill="#ffffff"
            />

            {elements.map((element) => (
              <CanvasShape
                key={element.id}
                element={element}
                onSelect={onSelectElement}
                onChange={onUpdateElement}
                registerRef={registerShapeRef}
              />
            ))}

            {/* Transformer: handles resize and rotate for selected shape */}
            <Transformer
              ref={transformerRef}
              rotateEnabled={true}
              borderStroke="#2563eb"
              anchorStroke="#2563eb"
              anchorFill="#ffffff"
              anchorSize={9}
              anchorCornerRadius={2}
              padding={2}
              keepRatio={false}
              boundBoxFunc={(oldBox, newBox) => {
                // Prevent collapsing below 10px
                if (newBox.width < 10 || newBox.height < 10) return oldBox;
                return newBox;
              }}
            />
          </Layer>

          {/* Layer 2: Live preview line while drawing — no interaction needed */}
          <Layer listening={false}>
            {previewPoints && (
              <Line
                points={previewPoints}
                stroke="#2563eb"
                strokeWidth={2}
                tension={activeTool === 'pencil' ? 0.4 : 0}
                lineCap="round"
                lineJoin="round"
                dash={activeTool === 'line' ? [6, 4] : undefined}
              />
            )}
          </Layer>
        </Stage>
      </div>

      {/* Zoom control pill — bottom left */}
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

      {/* Active tool hint */}
      {(activeTool === 'pencil' || activeTool === 'line') && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 px-3 py-1.5 bg-slate-900/80 text-white text-xs rounded-full font-medium pointer-events-none select-none">
          {activeTool === 'pencil'
            ? '✏️ Pencil — draw freely, closed shapes auto-detected'
            : '📏 Line — click & drag to draw a straight line'}
        </div>
      )}
    </main>
  );
}

export default CanvasWorkspace;
